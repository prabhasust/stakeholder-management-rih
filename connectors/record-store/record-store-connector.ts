// CON-08, the record store connector (FR-001 to FR-005, FR-043; connector specification §3).
// It acts as the signed-in user: a service identity is refused before any call, and the user's own token
// is the only credential sent. Every operation takes one record and returns a ConnectorResult; none
// throws for an expected failure. It keeps no queue and no copy of a change (D12).
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { CircuitBreaker } from "../shared/circuit-breaker";
import { filterDataClasses } from "../shared/data-class-filter";
import { createPerUserRateLimiter, type PerUserRateLimiter, type RequestUsage } from "../shared/rate-limiter";
import { createPayloadFreeDiagnostic } from "../shared/request-context";
import { isEligibleRetryCategory, retryConnectorCall } from "../shared/retry";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import type { SharedErrorCategory } from "../shared/types";
import { isRepeatableForWrite, rowHoldsValues } from "./write-once";
import { isConnectorFailure, makeFailure, type ConnectorFailure } from "./failure";
import { loadContract, validateAgainstContract, type RecordStoreContract } from "./contract";
import {
  archiveBody, associationOf, AUDIT_SELECT, auditFilterOf, displayOf, entitySetOf, equalsTerm, FieldError,
  fieldOfColumn, fromRow, hasRoleTerm, idOfDeletedEntry, includeArchivedTerm, isTableName, knownClassOf, schemaNameFor,
  searchEntities, selectOf, tableOfEntityName, toHistoryEntry, toWriteBody, withoutSecuredNulls, type ChangeHistoryEntry,
} from "./mapping";
import type {
  CallContext, ListQuery, RecordFields, RecordStorePort, Relationship, SearchHit, SearchOptions, StoredRecord,
} from "./port";
import type { RecordStoreConnectorSettings } from "./settings";
import { interpretVendorReply, type VendorReply } from "./vendor-errors";
import { DATA_API_PATH, SEARCH_API_PATH, WebApiClient, type WebApiRequest } from "./web-api-client";
import type { TableName } from "../../packages/canonical-model/types";

export type { CallContext } from "./port";

const TARGET = "CON-08";
const MAX_PAGE_SIZE = 100;
const MAX_FIELDS = 60;
const MAX_KEYWORD = 100;
const FIXED_AT_CREATION = ["scope", "sensitivity"];
const OPERATIONS = [
  "health", "capabilities", "createRecord", "readRecord", "listRecords", "updateRecord", "archiveRecord",
  "associate", "searchRecords", "listChangesSince", "readChangeHistory",
];

/** What one call learns on the way, for its diagnostic: the fields it dropped and the attempts it repeated. */
interface CallNotes {
  omittedFieldNames: string[];
  retryCount: number;
}
const callNotes = new AsyncLocalStorage<CallNotes>();

type Json = Record<string, unknown>;
type CallSpec = Omit<WebApiRequest, "userToken" | "requestIdentifier" | "attemptTimeoutMilliseconds">;

function refuse(fieldName?: string): never {
  throw makeFailure("bad_data", { fieldName });
}

function requireTable(table: unknown): asserts table is TableName {
  if (!isTableName(table)) refuse();
}

function requireWithin(value: number | undefined, minimum: number, maximum: number, fieldName: string): void {
  if (value !== undefined && (!Number.isInteger(value) || value < minimum || value > maximum)) refuse(fieldName);
}

export class RecordStoreConnector implements RecordStorePort {
  private readonly client: WebApiClient;
  private readonly contract: RecordStoreContract;

  // One breaker for the store: it is the store that is down, not one user's calls.
  private readonly breaker: CircuitBreaker;
  private readonly limiter: PerUserRateLimiter;

  public constructor(private readonly settings: RecordStoreConnectorSettings, contract?: RecordStoreContract) {
    this.client = new WebApiClient(settings);
    this.limiter = createPerUserRateLimiter({
      timeoutMilliseconds: settings.callBudgetMilliseconds, retryLimit: settings.retryLimit,
      backOffMilliseconds: settings.backOffMilliseconds, circuitBreakerOpenMilliseconds: settings.breakerOpenMilliseconds,
      processingLocation: settings.processingLocation, approvedDataClasses: [...settings.approvedDataClasses],
      rateLimit: settings.requestLimit,
    });
    this.breaker = new CircuitBreaker(settings.breakerOpenMilliseconds, settings.breakerFailureThreshold);
    this.contract = contract ?? loadContract();
  }

  // ----- the call wrapper -----

  /** Runs one operation as the caller: refuses a service identity, then turns what it throws into a result. */
  private async run<T>(operation: string, context: CallContext, work: () => Promise<T>): Promise<ConnectorResult<T>> {
    const startedAt = Date.now();
    const elapsed = (): number => Date.now() - startedAt;
    const notes: CallNotes = { omittedFieldNames: [], retryCount: 0 };
    let result: ConnectorResult<T>;
    try {
      if (context.identity.kind !== "signed-in") throw makeFailure("forbidden");
      const value = await callNotes.run(notes, work);
      result = createSuccessResult({ operation, value, durationMilliseconds: elapsed(), retryCount: notes.retryCount });
    } catch (error) {
      const failure = toFailure(error);
      result = createFailureResult({
        operation, category: failure.category, durationMilliseconds: elapsed(), retryCount: notes.retryCount,
        retryAfterMilliseconds: failure.retryAfterMilliseconds, fieldName: failure.fieldName, ruleId: failure.ruleId,
      });
    }
    // One diagnostic per call: names and numbers only, never a value, a record id or a token (FR-012).
    this.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET, operation, outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: elapsed(), retryCount: notes.retryCount, omittedFieldNames: notes.omittedFieldNames,
      requestIdentifier: context.requestContext.requestIdentifier, correlationIdentifier: context.requestContext.correlationIdentifier,
    }));
    return result;
  }

  /** Where this connector sends its calls. Used to check which mode the factory chose. */
  public get target(): { mode: "simulated" | "sandbox"; baseUrl: string } {
    return { mode: this.settings.mode, baseUrl: this.settings.baseUrl };
  }

  /** The requests each user has made in their current window, against half of the configured limit. */
  public requestUsage(): RequestUsage[] {
    return this.limiter.usageReport();
  }

  /**
   * Drops the fields whose data class the store is not approved to receive (CF-09, FR-011); their names go to
   * the diagnostic and the rest is sent. A name the table does not declare has no class to judge: it is kept
   * here so the mapping refuses it as bad_data, naming the field, and nothing is sent (T-DM-01, T-DM-10).
   */
  private approvedFields(table: TableName, fields: RecordFields): RecordFields {
    const classes: Record<string, string> = {};
    const declared: RecordFields = {};
    const undeclared: RecordFields = {};
    for (const [field, value] of Object.entries(fields)) {
      const dataClass = knownClassOf(table, field);
      if (!dataClass) { undeclared[field] = value; continue; }
      declared[field] = value;
      // A suggested value takes the class of the field it targets; every class is approved here, so the strictest stands in.
      classes[field] = dataClass === "by-target-field" ? "restricted" : dataClass;
    }
    const filtered = filterDataClasses({
      value: declared, approvedDataClasses: classes, targetApprovedDataClasses: [...this.settings.approvedDataClasses],
      processingLocation: this.settings.processingLocation,
    });
    callNotes.getStore()?.omittedFieldNames.push(...filtered.omittedFieldNames);
    return { ...filtered.value, ...undeclared };
  }

  /**
   * Sends a request as the user and returns the reply, or throws the failure its status stands for. A throttled,
   * unavailable or timed-out attempt is repeated within the call budget (FR-005); see `guarded`.
   */
  private async call(context: CallContext, spec: CallSpec, table?: TableName): Promise<VendorReply> {
    return this.guarded(isEligibleRetryCategory, () => this.attempt(context, spec, table));
  }

  /**
   * Runs the attempts of one call: refuses at once while the breaker is open, waits as the store asked
   * (`Retry-After`) and ends as `throttled` when that is longer than the budget left. The breaker counts a call
   * that ended unavailable or timed out; any answer from the store other than throttled resets it.
   */
  private async guarded<T>(isEligible: (category: SharedErrorCategory) => boolean, attempt: () => Promise<T>): Promise<T> {
    if (!this.breaker.canPass()) throw makeFailure("unavailable");
    let attempts = 0;
    try {
      const value = await retryConnectorCall(() => { attempts += 1; return attempt(); }, {
        retryLimit: this.settings.retryLimit,
        backOffMilliseconds: this.settings.backOffMilliseconds,
        timeoutMilliseconds: this.settings.callBudgetMilliseconds,
        attemptTimeoutMilliseconds: this.settings.attemptTimeoutMilliseconds,
        jitter: true,
        throttledWhenRetryAfterExceedsBudget: true,
        isEligible,
      });
      this.breaker.recordSuccess();
      return value;
    } catch (error) {
      const category = isConnectorFailure(error) ? error.category : undefined;
      if (category === "unavailable" || category === "timeout") this.breaker.recordFailure();
      else if (category !== "throttled") this.breaker.recordSuccess();
      throw error;
    } finally {
      const notes = callNotes.getStore();
      if (notes) notes.retryCount += Math.max(0, attempts - 1);
    }
  }

  /**
   * A save that is repeated only when the store did not apply it (write-once.ts). If a repeat is refused as
   * out of date or as already existing, the record is read: when it holds what was sent, the call succeeded.
   */
  private async write(context: CallContext, table: TableName, id: string, spec: CallSpec, body: Json): Promise<VendorReply> {
    let attempts = 0;
    try {
      return await this.guarded(isRepeatableForWrite, () => { attempts += 1; return this.attempt(context, spec, table); });
    } catch (error) {
      if (attempts > 1 && isConnectorFailure(error) && error.category === "conflict") {
        const stored = await this.attempt(context, { method: "GET", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})` }, table).catch(() => undefined);
        if (stored && rowHoldsValues(stored.body as Json, body)) return { status: 204, headers: {}, body: undefined };
      }
      throw error;
    }
  }

  /** One request, one reply. */
  private async attempt(context: CallContext, spec: CallSpec, table?: TableName): Promise<VendorReply> {
    // Half of the configured limit for each user (NFR-003); a user over it is told to wait, and no request is sent.
    const turn = this.limiter.tryAcquire(context.identity.reference);
    if (!turn.allowed) throw makeFailure("throttled", { retryAfterMilliseconds: turn.waitMilliseconds });
    const reply = await this.client.send({
      ...spec,
      userToken: context.userToken,
      requestIdentifier: context.requestContext.requestIdentifier,
      attemptTimeoutMilliseconds: this.settings.attemptTimeoutMilliseconds,
    });
    const failure = interpretVendorReply(reply, (column) => (table ? fieldOfColumn(table, column) : undefined));
    if (failure) throw makeFailure(failure.category, failure);
    return reply;
  }

  private checkAgainstContract(schemaName: string, value: unknown): void {
    if (validateAgainstContract(this.contract, schemaName, value).length > 0) throw makeFailure("bad_data");
  }

  // The version a write left the record at: the reply says it, or one more read does.
  private async versionAfterWrite(context: CallContext, table: TableName, id: string, reply: VendorReply): Promise<string> {
    const sent = reply.headers.etag;
    if (typeof sent === "string" && sent !== "") return sent;
    return (await this.fetchRecord(context, table, id, [])).version;
  }

  private async fetchRecord(context: CallContext, table: TableName, id: string, fields: string[]): Promise<StoredRecord> {
    const reply = await this.call(context, {
      method: "GET", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})`, query: { $select: selectOf(table, fields) },
    }, table);
    this.checkAgainstContract(schemaNameFor(table), withoutSecuredNulls(table, reply.body as Json));
    return fromRow(table, reply.body as Json) as StoredRecord;
  }

  // ----- operations -----

  public async health(context: CallContext): Promise<ConnectorResult<{ status: "ok" | "unavailable"; mode: string }>> {
    return this.run("health", context, async () => {
      try {
        await this.call(context, {
          method: "GET", path: `${DATA_API_PATH}/${entitySetOf("setting")}`,
          query: { $select: selectOf("setting", []) }, headers: { Prefer: "odata.maxpagesize=1" },
        });
        return { status: "ok" as const, mode: this.settings.mode };
      } catch (error) {
        const failure = toFailure(error);
        if (failure.category === "unavailable" || failure.category === "timeout" || failure.category === "throttled") {
          return { status: "unavailable" as const, mode: this.settings.mode };
        }
        throw error;
      }
    });
  }

  public capabilities(): ConnectorResult<string[]> {
    return createSuccessResult({ operation: "capabilities", value: [...OPERATIONS] });
  }

  public async createRecord(context: CallContext, table: TableName, fields: RecordFields): Promise<ConnectorResult<{ id: string; version: string }>> {
    return this.run("createRecord", context, async () => {
      requireTable(table);
      const body = toWriteBody(table, this.approvedFields(table, fields));
      // The id is made once, here, so a retry of this call can never make a second record (R-06).
      const id = randomUUID();
      const reply = await this.write(context, table, id, {
        method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})`, headers: { "If-None-Match": "*" }, body,
      }, body);
      return { id, version: await this.versionAfterWrite(context, table, id, reply) };
    });
  }

  public async readRecord(context: CallContext, table: TableName, id: string, fields: string[]): Promise<ConnectorResult<StoredRecord>> {
    return this.run("readRecord", context, async () => {
      requireTable(table);
      requireWithin(fields.length, 1, MAX_FIELDS, "fields");
      return this.fetchRecord(context, table, id, fields);
    });
  }

  public async listRecords(context: CallContext, table: TableName, query: ListQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>> {
    return this.run("listRecords", context, async () => {
      requireTable(table);
      requireWithin(query.pageSize, 1, MAX_PAGE_SIZE, "pageSize");
      requireWithin(query.fields?.length, 1, MAX_FIELDS, "fields");
      const terms = [
        ...Object.entries(query.where ?? {}).map(([field, value]) => equalsTerm(table, field, value)),
        ...(query.hasRole ? [hasRoleTerm(query.hasRole)] : []),
        ...(query.includeArchived ? [includeArchivedTerm()] : []),
      ];
      const page = await this.readPage(context, table, {
        $select: selectOf(table, query.fields ?? []),
        ...(terms.length > 0 ? { $filter: terms.join(" and ") } : {}),
        ...(query.cursor ? { $skiptoken: query.cursor } : {}),
      }, `odata.maxpagesize=${query.pageSize ?? MAX_PAGE_SIZE}`);
      const records = uniqueById(page.entries.map((entry) => fromRow(table, entry) as StoredRecord));
      return { records, ...(page.nextCursor ? { nextCursor: page.nextCursor } : {}) };
    });
  }

  public async updateRecord(context: CallContext, table: TableName, id: string, version: string, changes: RecordFields): Promise<ConnectorResult<{ version: string }>> {
    return this.run("updateRecord", context, async () => {
      requireTable(table);
      // RS-13: scope and sensitivity are fixed at creation, so a change that names either goes nowhere.
      for (const field of FIXED_AT_CREATION) if (field in changes) throw makeFailure("bad_data", { fieldName: field, ruleId: "RS-13" });
      return { version: await this.writeExisting(context, table, id, version, toWriteBody(table, this.approvedFields(table, changes))) };
    });
  }

  public async archiveRecord(context: CallContext, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>> {
    return this.run("archiveRecord", context, async () => {
      requireTable(table);
      return { version: await this.writeExisting(context, table, id, version, archiveBody(table)) };
    });
  }

  private async writeExisting(context: CallContext, table: TableName, id: string, version: string, body: Json): Promise<string> {
    const reply = await this.write(context, table, id, {
      method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})`, headers: { "If-Match": version }, body,
    }, body);
    return this.versionAfterWrite(context, table, id, reply);
  }

  public async associate(context: CallContext, table: TableName, id: string, relationship: Relationship, targetId: string): Promise<ConnectorResult<Record<string, never>>> {
    return this.run("associate", context, async () => {
      requireTable(table);
      const association = associationOf(table, relationship, targetId);
      if (!association) refuse("relationship");
      await this.call(context, {
        method: "POST", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})/${association.navigation}/$ref`,
        body: { "@odata.id": `${this.client.originText}${DATA_API_PATH}${association.targetPath}` },
      }, table);
      return {};
    });
  }

  public async searchRecords(context: CallContext, keyword: string, options: SearchOptions = {}): Promise<ConnectorResult<{ hits: SearchHit[]; count: number; nextCursor?: string }>> {
    return this.run("searchRecords", context, async () => {
      if (typeof keyword !== "string" || keyword.length < 1 || keyword.length > MAX_KEYWORD) refuse("keyword");
      requireWithin(options.top, 1, MAX_PAGE_SIZE, "top");
      const skip = options.cursor === undefined ? 0 : Number(options.cursor);
      requireWithin(skip, 0, 10000, "cursor");
      const reply = await this.call(context, {
        method: "POST", path: `${SEARCH_API_PATH}/query`,
        body: { search: keyword, entities: searchEntities(), top: options.top ?? MAX_PAGE_SIZE, skip, count: true },
      });
      this.checkAgainstContract("SearchResponse", reply.body);
      const found = reply.body as { Count: number; Value: Array<{ Id: string; EntityName: string; Attributes: Json }> };
      const hits = found.Value.flatMap((hit) => {
        const table = tableOfEntityName(hit.EntityName);
        return table ? [{ table, id: hit.Id, display: displayOf(hit.Attributes) }] : [];
      });
      const next = skip + found.Value.length;
      return { hits, count: found.Count, ...(next < found.Count ? { nextCursor: String(next) } : {}) };
    });
  }

  public async listChangesSince(context: CallContext, table: TableName, changeToken?: string): Promise<ConnectorResult<{ changed: StoredRecord[]; nextChangeToken: string }>> {
    return this.run("listChangesSince", context, async () => {
      requireTable(table);
      const changed: StoredRecord[] = [];
      let cursor: string | undefined;
      do {
        const page = await this.readPage(context, table, {
          $select: selectOf(table, []),
          ...(changeToken ? { $deltatoken: changeToken } : {}),
          ...(cursor ? { $skiptoken: cursor } : {}),
        }, `odata.track-changes,odata.maxpagesize=${MAX_PAGE_SIZE}`);
        changed.push(...page.entries.map((entry) => changeEntryOf(table, entry)));
        cursor = page.nextCursor;
        if (!cursor && !page.nextChangeToken) refuse();
        if (!cursor) return { changed: uniqueById(changed), nextChangeToken: page.nextChangeToken as string };
      } while (cursor);
      return refuse();
    });
  }

  public async readChangeHistory(context: CallContext, table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>> {
    return this.run("readChangeHistory", context, async () => {
      requireTable(table);
      const reply = await this.call(context, {
        method: "GET", path: `${DATA_API_PATH}/audits`, query: { $filter: auditFilterOf(id), $select: AUDIT_SELECT },
      }, table);
      const rows = (reply.body as { value?: unknown })?.value;
      if (!Array.isArray(rows)) refuse();
      for (const row of rows) this.checkAgainstContract("AuditEntry", row);
      return rows.flatMap((row) => toHistoryEntry(row as Json) ?? []);
    });
  }

  // One page of a table: its entries checked against the contract, the cursor for the next page and, on the
  // last page of a change feed, the token to ask from next time.
  private async readPage(
    context: CallContext, table: TableName, query: Record<string, string>, prefer: string,
  ): Promise<{ entries: Json[]; nextCursor?: string; nextChangeToken?: string }> {
    const reply = await this.call(context, {
      method: "GET", path: `${DATA_API_PATH}/${entitySetOf(table)}`, query, headers: { Prefer: prefer },
    }, table);
    const body = reply.body as Json | undefined;
    const entries = body?.value;
    if (!body || !Array.isArray(entries)) return refuse();
    this.checkAgainstContract("RecordPage", { ...body, value: [] });
    for (const entry of entries as Json[]) {
      if (idOfDeletedEntry(entry)) this.checkAgainstContract("DeletedEntity", entry);
      else this.checkAgainstContract(schemaNameFor(table), withoutSecuredNulls(table, entry));
    }
    return {
      entries: entries as Json[],
      nextCursor: tokenOf(body["@odata.nextLink"], "$skiptoken"),
      nextChangeToken: tokenOf(body["@odata.deltaLink"], "$deltatoken"),
    };
  }
}

function tokenOf(link: unknown, name: string): string | undefined {
  return typeof link === "string" ? (new URL(link).searchParams.get(name) ?? undefined) : undefined;
}

// A change-feed entry is a record, or a notice that a record left the view (it was archived).
function changeEntryOf(table: TableName, entry: Json): StoredRecord {
  const removedId = idOfDeletedEntry(entry);
  return removedId ? ({ id: removedId, version: "" } as StoredRecord) : (fromRow(table, entry) as StoredRecord);
}

/** A page returns each record once, even if the store sent a row twice. */
function uniqueById<T extends { id: string }>(records: T[]): T[] {
  const seen = new Set<string>();
  return records.filter((record) => (seen.has(record.id) ? false : (seen.add(record.id), true)));
}

function toFailure(error: unknown): ConnectorFailure {
  if (isConnectorFailure(error)) return error;
  if (error instanceof FieldError) return makeFailure("bad_data", { fieldName: error.fieldName });
  // Anything else is unexpected content; the message could hold a value, so none is passed on.
  return makeFailure("bad_data");
}

export { TARGET as RECORD_STORE_CONNECTOR_ID };
