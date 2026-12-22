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
import { loadAccessContracts, validateAgainstContract, type RecordStoreContract } from "./contract";
import {
  ACCESS_LOG_ENTITY_SET, ACCESS_LOG_ORDER, accessLogBodyOf, accessLogEntryOfRow, accessLogFilterOf, splitStoredLogRow, countFilterOf, archiveBody, associationOf, AUDIT_SELECT, auditFilterOf, displayOf, entitySetOf, equalsTerm, FieldError,
  fieldOfColumn, fromRow, hasRoleTerm, idOfDeletedEntry, includeArchivedTerm, isTableName, knownClassOf, relatedOf, restoreBody, schemaNameFor,
  SCOPE_CHANGE_ACTION, searchEntities, searchEntitiesFor, selectOf, tableOfEntityName, toHistoryEntry, toWriteBody, topicsNavigationOf,
  withoutSecuredNulls, type ChangeHistoryEntry,
  AUDIT_SELECT_WITH_VALUES, hierarchyTerm, inTerm, isRecordId, toAuditedHistoryEntry, withStoredDefaults, type AuditedChangeHistoryEntry,
  isSimulatedOnlyTable, pointsAtPosition, POSITION_ACTIONS,
} from "./mapping";
import { interactionTerms, keysetTerms, orderByTextOf } from "./interaction-terms";
import { COUNTABLE_TABLES, countQueryFilterOf, isCountCell } from "./count-query";
import { checkUsageMark, usageMarkIdOf } from "./usage-mark";
import {
  isServiceCallContext, type AccessLogEntryInput, type AccessLogEntryPage, type AccessLogListPort, type AccessLogListQuery,
  type CallContext, type CountCell, type CountQuery, type UsageMark, type InteractionStorePort, type ListQuery, type RecordFields, type RelatedQuery,
  type RecordStorePort, type Relationship, type ScopeChangePort, type ScopeChangeResult, type SearchHit, type SearchOptions,
  type ServiceCallContext, type StoredRecord,
  isAuditCallContext, isDirectorySyncCallContext, type AuditCallContext, type ChangeSetResult, type ChangeSetWrite,
  type DirectorySyncCallContext, type HierarchyPageQuery, type InternalPersonFields, type RegisterStorePort,
  isReminderCheckCallContext, type ReminderCheckCallContext, type ReminderCheckPort, type ReminderFacts,
  isAiLogWriterCallContext, type AiLogWriterCallContext, type AiLogWriterPort, type AiSuggestionOutcome, type NewAiSuggestionRow,
  isNotificationJobCallContext, type NewReminderNotification, type NotificationClaim, type NotificationJobCallContext, type NotificationJobPort,
  type NotificationWorkRow, type TeamsChoiceRow,
  type OpenVersionState, type PositionActionLog, type PositionStateRequest, type PositionStateResult, type PositionStorePort,
} from "./port";
import {
  isPolicyWatchCallContext, isSourceId, isSourceItemId, MAX_WATCH_STATE_ITEMS, WATCH_ITEM_CHANGEABLE_FIELDS, type PolicyWatchCallContext,
  type PolicyWatchStorePort, type StoredReadPosition, type StoredWatchItemKey, type WatchItemWrite,
} from "./policy-watch-store";
import type { RecordStoreConnectorSettings } from "./settings";
import { interpretVendorReply, type VendorReply } from "./vendor-errors";
import { DATA_API_PATH, SEARCH_API_PATH, WebApiClient, type WebApiRequest } from "./web-api-client";
import type { TableName } from "../../packages/canonical-model/types";

export type { CallContext } from "./port";

const TARGET = "CON-08";
const MAX_PAGE_SIZE = 100;
const MAX_FIELDS = 60;
const MAX_KEYWORD = 100;
/** F-013 CR-F013-01: a search names at most five tables. */
const MAX_SEARCH_TABLES = 5;
const FIXED_AT_CREATION = ["scope", "sensitivity"];
/** F-014 (ADR-F014-02): a change set holds 2 to 10 writes; F-016 (CR-F016-01 F) raises that to 60; F-034 (CR-06) to 200. */
const MIN_CHANGE_SET_WRITES = 2;
const MAX_CHANGE_SET_WRITES = 200;
/** F-020 (data-model 5.1): one proposal holds at most 52 rows, so its change set stays below the store's limit (60 when F-020 set it; 200 since F-034 CR-06). */
const MAX_AI_LOG_ROWS = 52;
/** The most pages of related rows one call follows (100 rows a page): more than an interaction's topics, or its 250 documents. */
const MAX_RELATED_PAGES = 10;
/** F-021 RS-23: the step 1 columns of the reminder read, and the setting row it reads (ADR-F021-07). */
/** RS-48: the only columns of a notification the job reads. */
const NOTIFICATION_WORK_FIELDS = ["eventKey", "kind", "recordTable", "record", "recipient", "raisedOn", "teamsAllowed", "teamsState", "scope", "sensitivity"];
const REMINDER_FACT_FIELDS =["responsiblePerson", "dueDate", "dueDateSetOn", "status", "removal", "scope", "sensitivity"];
const REMINDER_SETTING_KEY = "commitment.reminders";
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

/** What the connector needs of the Web API client; a unit test passes a fake that sends nothing. */
export type WebApiSender = Pick<WebApiClient, "originText" | "send">;

export class RecordStoreConnector implements RecordStorePort, ScopeChangePort, AccessLogListPort, RegisterStorePort, InteractionStorePort, ReminderCheckPort, AiLogWriterPort, PositionStorePort, NotificationJobPort, PolicyWatchStorePort {
  private readonly client: WebApiSender;
  private readonly contract: RecordStoreContract;

  // One breaker for the store: it is the store that is down, not one user's calls.
  private readonly breaker: CircuitBreaker;
  private readonly limiter: PerUserRateLimiter;

  public constructor(private readonly settings: RecordStoreConnectorSettings, contract?: RecordStoreContract, client?: WebApiSender) {
    this.client = client ?? new WebApiClient(settings);
    this.limiter = createPerUserRateLimiter({
      timeoutMilliseconds: settings.callBudgetMilliseconds, retryLimit: settings.retryLimit,
      backOffMilliseconds: settings.backOffMilliseconds, circuitBreakerOpenMilliseconds: settings.breakerOpenMilliseconds,
      processingLocation: settings.processingLocation, approvedDataClasses: [...settings.approvedDataClasses],
      rateLimit: settings.requestLimit,
    });
    this.breaker = new CircuitBreaker(settings.breakerOpenMilliseconds, settings.breakerFailureThreshold);
    // F-005's contract with F-006's overlay: without it the access log, count and scope-change operations would be
    // refused as bad data by every connector built with the defaults.
    this.contract = contract ?? loadAccessContracts();
  }

  // ----- the call wrapper -----

  /** Runs one operation as the caller: refuses a service identity, then turns what it throws into a result. */
  private async run<T>(operation: string, context: CallContext, work: () => Promise<T>): Promise<ConnectorResult<T>> {
    const refusal = context.identity.kind !== "signed-in" ? makeFailure("forbidden") : undefined;
    return this.runChecked(operation, context, refusal, work);
  }

  /**
   * Runs one operation as the caller, and refuses it before any request when it touches a table whose rules exist in the mock
   * only and this is not simulated mode (F-022, record-store-delta.md section 4). A mode check on the operation, not a filter on
   * the rows it would return, so nothing is ever answered from a store that does not hold the rule (P18, IA-19).
   */
  private async runOnTables<T>(operation: string, context: CallContext, tables: readonly unknown[], work: () => Promise<T>): Promise<ConnectorResult<T>> {
    const refusal = context.identity.kind !== "signed-in" ? makeFailure("forbidden")
      : this.settings.mode !== "simulated" && tables.some(isSimulatedOnlyTable) ? makeFailure("unavailable") : undefined;
    return this.runChecked(operation, context, refusal, work);
  }

  /**
   * Runs one of the two service operations (F-006): anything but a context made by createServiceCallContext is
   * refused as not_allowed before a request is built, so a user's token never reaches the log or the count.
   */
  private async runAsService<T>(operation: string, context: ServiceCallContext, work: () => Promise<T>): Promise<ConnectorResult<T>> {
    const refusal = isServiceCallContext(context) ? undefined : makeFailure("not_allowed");
    return this.runChecked(operation, context, refusal, work);
  }

  private async runChecked<T>(
    operation: string, context: Pick<CallContext, "requestContext">, refusal: ConnectorFailure | undefined, work: () => Promise<T>,
  ): Promise<ConnectorResult<T>> {
    const startedAt = Date.now();
    const elapsed = (): number => Date.now() - startedAt;
    const notes: CallNotes = { omittedFieldNames: [], retryCount: 0 };
    let result: ConnectorResult<T>;
    try {
      if (refusal) throw refusal;
      const value = await callNotes.run(notes, work);
      result = createSuccessResult({ operation, value, durationMilliseconds: elapsed(), retryCount: notes.retryCount });
    } catch (error) {
      const failure = toFailure(error);
      result = createFailureResult({
        operation, category: failure.category, durationMilliseconds: elapsed(), retryCount: notes.retryCount,
        retryAfterMilliseconds: failure.retryAfterMilliseconds, fieldName: failure.fieldName, ruleId: failure.ruleId, reason: failure.reason,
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
  private async guarded<T>(isEligible: (category: SharedErrorCategory) => boolean, attempt: () => Promise<T>, retryLimit: number = this.settings.retryLimit): Promise<T> {
    if (!this.breaker.canPass()) throw makeFailure("unavailable");
    let attempts = 0;
    try {
      const value = await retryConnectorCall(() => { attempts += 1; return attempt(); }, {
        retryLimit,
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
    return withStoredDefaults(table, fields, fromRow(table, reply.body as Json)) as StoredRecord;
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

  public async createRecord(context: CallContext, table: TableName, fields: RecordFields, callerId?: string): Promise<ConnectorResult<{ id: string; version: string }>> {
    return this.runOnTables("createRecord", context, [table], async () => {
      requireTable(table);
      const body = toWriteBody(table, this.approvedFields(table, fields));
      // The id is made once, here or by the caller, so a retry can never make a second record (R-06, F-016 FR-017).
      if (callerId !== undefined && !isRecordId(callerId)) refuse("id");
      const id = callerId ?? randomUUID();
      const reply = await this.write(context, table, id, {
        method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})`, headers: { "If-None-Match": "*" }, body,
      }, body);
      return { id, version: await this.versionAfterWrite(context, table, id, reply) };
    });
  }

  public async readRecord(context: CallContext, table: TableName, id: string, fields: string[]): Promise<ConnectorResult<StoredRecord>> {
    return this.runOnTables("readRecord", context, [table], async () => {
      requireTable(table);
      requireWithin(fields.length, 1, MAX_FIELDS, "fields");
      return this.fetchRecord(context, table, id, fields);
    });
  }

  public async listRecords(context: CallContext, table: TableName, query: ListQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>> {
    return this.runOnTables("listRecords", context, [table, ...linkTargetsOf(table, query)], async () => {
      requireTable(table);
      requireWithin(query.pageSize, 1, MAX_PAGE_SIZE, "pageSize");
      requireWithin(query.fields?.length, 1, MAX_FIELDS, "fields");
      const terms = [
        ...Object.entries(query.where ?? {}).map(([field, value]) => equalsTerm(table, field, value)),
        ...(query.hasRole ? [hasRoleTerm(query.hasRole)] : []),
        ...(query.includeArchived ? [includeArchivedTerm()] : []),
        // F-014: 1 to 100 values, checked here, so a longer list is refused before anything is sent.
        ...(query.whereIn ? [inTerm(table, query.whereIn.field, query.whereIn.values)] : []),
        // F-016: the interaction-only options, each checked before anything is sent.
        ...interactionTerms(table, query),
        ...keysetTerms(table, query),
      ];
      // Only an interaction and (F-024) a document have topics to expand.
      const topicsNavigation = topicsNavigationOf(table);
      if (query.expandTopics && topicsNavigation === undefined) refuse("expandTopics");
      const page = await this.readPage(context, table, {
        $select: selectOf(table, query.fields ?? []),
        ...(query.expandTopics && topicsNavigation ? { $expand: topicsExpand(topicsNavigation) } : {}),
        ...(terms.length > 0 ? { $filter: terms.join(" and ") } : {}),
        ...(query.orderBy ? { $orderby: orderByTextOf(table, query.orderBy) } : {}),
        ...(query.cursor ? { $skiptoken: query.cursor } : {}),
      }, `odata.maxpagesize=${query.pageSize ?? MAX_PAGE_SIZE}`);
      const records = uniqueById(page.entries.map((entry) => {
        const record = withStoredDefaults(table, query.fields ?? [], fromRow(table, entry)) as StoredRecord;
        if (!query.expandTopics) return record;
        const topics = (entry[topicsNavigation as string] ?? []) as Json[];
        return { ...record, topics: topics.map((topic) => fromRow("topic", topic)) } as unknown as StoredRecord;
      }));
      return { records, ...(page.nextCursor ? { nextCursor: page.nextCursor } : {}) };
    });
  }

  public async updateRecord(context: CallContext, table: TableName, id: string, version: string, changes: RecordFields): Promise<ConnectorResult<{ version: string }>> {
    return this.runOnTables("updateRecord", context, [table], async () => {
      refuseAccessLogChange(table);
      requireTable(table);
      // RS-13: scope and sensitivity are fixed at creation, so a change that names either goes nowhere.
      for (const field of FIXED_AT_CREATION) if (field in changes) throw makeFailure("bad_data", { fieldName: field, ruleId: "RS-13" });
      return { version: await this.writeExisting(context, table, id, version, toWriteBody(table, this.approvedFields(table, changes))) };
    });
  }

  public async archiveRecord(context: CallContext, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>> {
    return this.runOnTables("archiveRecord", context, [table], async () => {
      refuseAccessLogChange(table);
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
    return this.runOnTables("associate", context, [table], async () => {
      refuseAccessLogChange(table);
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

  // ----- F-016 CR-F016-01 parts B and D: restore, related rows, disassociate -----

  /**
   * Makes a removed interaction active again and clears its `removal` in the same update. The body is sent for any
   * table: the store, not this connector, refuses a restore that RS-12 does not allow.
   */
  public async restoreRecord(context: CallContext, table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>> {
    return this.run("restoreRecord", context, async () => {
      refuseAccessLogChange(table);
      requireTable(table);
      return { version: await this.writeExisting(context, table, id, version, restoreBody(table)) };
    });
  }

  /**
   * F-016 CR-F016-09: the bound function that says whether a link of the interaction is hidden from the caller.
   * Outside simulated mode: `unavailable`, no call, so a confirm and a date change are refused there. The real store
   * needs an elevated read, accepted with conditions (DEC-F016-CR09): the security lead reviews the rule before it is
   * built, and a person tests it in sandbox. Both are open.
   */
  public async hasHiddenLinks(context: CallContext, id: string, table: "interaction" | "commitment" = "interaction"): Promise<ConnectorResult<{ hidden: boolean; hiddenWithoutRole: boolean }>> {
    return this.runSimulatedOnly("hasHiddenLinks", context, async () => {
      if (!isRecordId(id)) refuse("id");
      // F-021 CR-F021-13: a commitment is asked the same way; any other table is refused before a call.
      if (table !== "interaction" && table !== "commitment") refuse("table");
      const reply = await this.call(context, {
        method: "GET", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})/Microsoft.Dynamics.CRM.srih_HasHiddenLinks()`,
      }, table);
      const body = (reply.body ?? {}) as Json;
      // An interaction's contract declares two properties (F-015 CR-F015-03 B) and a commitment's one (F-021); any other
      // shape is refused. A commitment has no "without a role" question, so that answer is false for it.
      const expected = table === "interaction" ? ["HasHiddenLinks", "HasHiddenLinksWithoutRole"] : ["HasHiddenLinks"];
      const isExpectedShape = Object.keys(body).length === expected.length && expected.every((name) => typeof body[name] === "boolean");
      if (!isExpectedShape) return refuse();
      return { hidden: body.HasHiddenLinks as boolean, hiddenWithoutRole: body.HasHiddenLinksWithoutRole === true };
    });
  }

  /** The rows related to one record, as the user may see them, such as an interaction's topics. */
  public async listRelated(
    context: CallContext, table: TableName, id: string, relationship: Relationship, query: RelatedQuery = {},
  ): Promise<ConnectorResult<{ records: StoredRecord[] }>> {
    return this.run("listRelated", context, async () => {
      requireTable(table);
      const related = relatedOf(table, relationship);
      if (!related) refuse("relationship");
      if (!isRecordId(id)) refuse("id");
      requireWithin(query.pageSize, 1, MAX_PAGE_SIZE, "pageSize");
      requireWithin(query.fields?.length, 1, MAX_FIELDS, "fields");
      const fields = query.fields ?? [];
      const path = `${DATA_API_PATH}/${entitySetOf(table)}(${id})/${related.navigation}`;
      const records: StoredRecord[] = [];
      let cursor: string | undefined;
      for (let pages = 0; pages < MAX_RELATED_PAGES; pages += 1) {
        const page = await this.readPage(context, related.relatedTable, {
          $select: selectOf(related.relatedTable, fields), ...(cursor ? { $skiptoken: cursor } : {}),
        }, `odata.maxpagesize=${query.pageSize ?? MAX_PAGE_SIZE}`, path);
        records.push(...page.entries.map((entry) => fromRow(related.relatedTable, entry) as StoredRecord));
        cursor = page.nextCursor;
        if (!cursor) return { records: uniqueById(records) };
      }
      // More pages than any interaction has topics or documents (250 at most): not a reply this store gives.
      return refuse();
    });
  }

  /** Takes one record off a relationship. Repeated only when the store did not apply it (503, 429). */
  public async disassociate(
    context: CallContext, table: TableName, id: string, relationship: Relationship, targetId: string,
  ): Promise<ConnectorResult<Record<string, never>>> {
    return this.run("disassociate", context, async () => {
      refuseAccessLogChange(table);
      requireTable(table);
      const association = associationOf(table, relationship, targetId);
      if (!association) refuse("relationship");
      if (!isRecordId(id) || !isRecordId(targetId)) refuse("id");
      await this.guarded(isRepeatableForWrite, () => this.attempt(context, {
        method: "DELETE", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})/${association.navigation}/$ref`,
        query: { $id: `${this.client.originText}${DATA_API_PATH}${association.targetPath}` },
      }, table));
      return {};
    });
  }

  public async searchRecords(context: CallContext, keyword: string, options: SearchOptions = {}): Promise<ConnectorResult<{ hits: SearchHit[]; count: number; nextCursor?: string }>> {
    return this.runOnTables("searchRecords", context, options.tables ?? [], async () => {
      if (typeof keyword !== "string" || keyword.length < 1 || keyword.length > MAX_KEYWORD) refuse("keyword");
      requireWithin(options.top, 1, MAX_PAGE_SIZE, "top");
      const skip = options.cursor === undefined ? 0 : Number(options.cursor);
      requireWithin(skip, 0, 10000, "cursor");
      requireWithin(options.tables?.length, 1, MAX_SEARCH_TABLES, "tables");
      requireWithin(options.fields?.length, 1, MAX_FIELDS, "fields");
      const entities = options.tables === undefined ? searchEntities() : searchEntitiesFor(options.tables, options.fields);
      const reply = await this.call(context, {
        method: "POST", path: `${SEARCH_API_PATH}/query`,
        body: { search: keyword, entities, top: options.top ?? MAX_PAGE_SIZE, skip, count: true },
      });
      this.checkAgainstContract("SearchResponse", reply.body);
      const found = reply.body as { Count: number; Value: Array<{ Id: string; EntityName: string; Attributes: Json }> };
      const hits = found.Value.flatMap((hit): SearchHit[] => {
        const table = tableOfEntityName(hit.EntityName);
        if (!table) return [];
        // Fields come back only when they were asked for; a hidden one is null, as in a record read (RS-10). The chosen
        // columns are checked against the table's own row schema, as a record read is.
        if (options.fields === undefined || options.tables === undefined) return [{ table, id: hit.Id, display: displayOf(hit.Attributes) }];
        this.checkAgainstContract(schemaNameFor(table), withoutSecuredNulls(table, hit.Attributes));
        const fields = { fields: fromRow(table, hit.Attributes) };
        return [{ table, id: hit.Id, display: displayOf(hit.Attributes), ...fields }];
      });
      const next = skip + found.Value.length;
      return { hits, count: found.Count, ...(next < found.Count ? { nextCursor: String(next) } : {}) };
    });
  }

  public async listChangesSince(context: CallContext, table: TableName, changeToken?: string): Promise<ConnectorResult<{ changed: StoredRecord[]; nextChangeToken: string }>> {
    return this.runOnTables("listChangesSince", context, [table], async () => {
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

  /**
   * The change history of one record. As the signed-in user: action, user and time only. As the audit call context
   * (F-014 DEC-F014-13; contract tests only): also each audited column's earlier and new value. The values are asked
   * for only after the private-mark check, so a cast or any other context follows the user path (and a service
   * identity there is refused). Outside simulated mode the audited read answers `unavailable` and sends nothing.
   */
  public readChangeHistory(context: AuditCallContext, table: TableName, id: string): Promise<ConnectorResult<AuditedChangeHistoryEntry[]>>;
  public readChangeHistory(context: CallContext, table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>>;
  public async readChangeHistory(
    context: CallContext | AuditCallContext, table: TableName, id: string,
  ): Promise<ConnectorResult<ChangeHistoryEntry[]> | ConnectorResult<AuditedChangeHistoryEntry[]>> {
    if (isAuditCallContext(context)) return this.readAuditedChangeHistory(context, table, id);
    return this.readUserChangeHistory(context as CallContext, table, id);
  }

  private async readAuditedChangeHistory(context: AuditCallContext, table: TableName, id: string): Promise<ConnectorResult<AuditedChangeHistoryEntry[]>> {
    const refusal = this.settings.mode === "simulated" ? undefined : makeFailure("unavailable");
    return this.runChecked("readChangeHistory", context, refusal, async () => {
      requireTable(table);
      if (!isRecordId(id)) refuse("id");
      const sender: CallContext = { identity: context.identity, userToken: context.auditToken, requestContext: context.requestContext };
      const reply = await this.call(sender, {
        method: "GET", path: `${DATA_API_PATH}/audits`, query: { $filter: auditFilterOf(id), $select: AUDIT_SELECT_WITH_VALUES },
      }, table);
      const rows = (reply.body as { value?: unknown })?.value;
      if (!Array.isArray(rows)) refuse();
      for (const row of rows) this.checkAgainstContract("AuditEntry", row);
      return rows.flatMap((row) => toAuditedHistoryEntry(table, row as Json) ?? []);
    });
  }

  private async readUserChangeHistory(context: CallContext, table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>> {
    return this.runOnTables("readChangeHistory", context, [table], async () => {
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

  // ----- F-014 CR-F014-01: change sets, the hierarchy and the directory sync -----

  /**
   * Applies 2 to 200 writes (F-034 CR-06) as one change set, all or none, as the signed-in user (ADR-F014-02). Two change sets made
   * on one version cannot both be applied: the second is refused `conflict` and none of its writes is kept. Repeated
   * only when the store did not apply it (503, 429); a timeout comes back as `timeout`.
   */
  public async applyChangeSet(context: CallContext, writes: ChangeSetWrite[]): Promise<ConnectorResult<ChangeSetResult>> {
    return this.runOnTables("applyChangeSet", context, Array.isArray(writes) ? writes.map((write) => (write?.action === "end-assignment" ? undefined : write?.table)) : [], async () => {
      if (!Array.isArray(writes) || writes.length < MIN_CHANGE_SET_WRITES || writes.length > MAX_CHANGE_SET_WRITES) refuse("writes");
      const requests = writes.map((write, index) => this.changeSetRequestOf(write, index));
      const reply = await this.guarded(isRepeatableForWrite, () => this.attempt(context, {
        method: "POST", path: `${DATA_API_PATH}/$batch`, body: { requests },
      }));
      this.checkAgainstContract("ChangeSetResponse", reply.body);
      const responses = (reply.body as { responses: Array<{ headers?: { ETag?: string } }> }).responses;
      if (responses.length !== writes.length) refuse();
      return {
        written: writes.map((write, index) => ({
          table: write.action === "end-assignment" ? "relationship-assignment" as const : write.table, id: write.id, version: responses[index].headers?.ETag ?? "",
        })),
      };
    });
  }

  /** One write of a change set as a `$batch` request: the same body and version header a single write sends. */
  private changeSetRequestOf(write: ChangeSetWrite, index: number): Json {
    if (!isRecordId(write?.id)) refuse("id");
    const table: TableName = write.action === "end-assignment" ? "relationship-assignment" : write.table;
    requireTable(table);
    refuseAccessLogChange(table);
    if (write.action === "associate" || write.action === "disassociate") return this.associationRequestOf(write, table, index);
    let headers: Record<string, string>;
    let body: Json;
    if (write.action === "create") {
      headers = { "If-None-Match": "*" };
      body = toWriteBody(table, this.approvedFields(table, write.fields));
    } else if (write.action === "update") {
      for (const field of FIXED_AT_CREATION) if (field in write.changes) throw makeFailure("bad_data", { fieldName: field, ruleId: "RS-13" });
      headers = { "If-Match": write.version };
      body = toWriteBody(table, this.approvedFields(table, write.changes));
    } else if (write.action === "end-assignment") {
      headers = { "If-Match": write.version };
      body = toWriteBody(table, { end: write.end });
    } else {
      return refuse("action");
    }
    return {
      id: String(index + 1), atomicityGroup: "change-set", method: "PATCH",
      url: `${DATA_API_PATH}/${entitySetOf(table)}(${write.id})`, headers, body,
    };
  }

  /** F-016: a topic taken on or off a record, as a `$batch` request: a POST to the `$ref` with the address, or a DELETE naming it in `$id`. */
  private associationRequestOf(
    write: Extract<ChangeSetWrite, { action: "associate" | "disassociate" }>, table: TableName, index: number,
  ): Json {
    const association = associationOf(table, write.relationship, write.targetId);
    if (!association || !isRecordId(write.targetId)) refuse("relationship");
    const address = `${DATA_API_PATH}/${entitySetOf(table)}(${write.id})/${association.navigation}/$ref`;
    const target = `${this.client.originText}${DATA_API_PATH}${association.targetPath}`;
    const common = { id: String(index + 1), atomicityGroup: "change-set", headers: {} };
    return write.action === "associate"
      ? { ...common, method: "POST", url: address, body: { "@odata.id": target } }
      : { ...common, method: "DELETE", url: `${address}?$id=${encodeURIComponent(target)}` };
  }

  /**
   * The organisations above one that the user may see (FR-020), from the store's `Above` operator. A level the user
   * may not see is left out and nothing says how many were. Outside simulated mode: `unavailable`, no call, until
   * OI-F014-01 confirms the real operator.
   */
  public async listAbove(context: CallContext, table: "organisation", id: string, fields: string[]): Promise<ConnectorResult<{ records: StoredRecord[] }>> {
    return this.runSimulatedOnly("listAbove", context, async () => {
      if (table !== "organisation") refuse("table");
      requireWithin(fields?.length, 1, MAX_FIELDS, "fields");
      // One page of 100 is more levels than any hierarchy holds; a reply with a next page is not one this store gives.
      const page = await this.readPage(context, table, {
        $select: selectOf(table, fields), $filter: hierarchyTerm("Above", id),
      }, `odata.maxpagesize=${MAX_PAGE_SIZE}`);
      if (page.nextCursor) refuse();
      return { records: uniqueById(page.entries.map((entry) => withStoredDefaults(table, fields, fromRow(table, entry)) as StoredRecord)) };
    });
  }

  /** One page of the organisations under one that the user may see (FR-024), from `Under`; otherwise as listAbove. */
  public async listUnder(
    context: CallContext, table: "organisation", id: string, query: HierarchyPageQuery,
  ): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>> {
    return this.runSimulatedOnly("listUnder", context, async () => {
      if (table !== "organisation") refuse("table");
      requireWithin(query.pageSize, 1, MAX_PAGE_SIZE, "pageSize");
      requireWithin(query.fields?.length, 1, MAX_FIELDS, "fields");
      const fields = query.fields ?? [];
      const page = await this.readPage(context, table, {
        $select: selectOf(table, fields), $filter: hierarchyTerm("Under", id), ...(query.cursor ? { $skiptoken: query.cursor } : {}),
      }, `odata.maxpagesize=${query.pageSize ?? MAX_PAGE_SIZE}`);
      const records = uniqueById(page.entries.map((entry) => withStoredDefaults(table, fields, fromRow(table, entry)) as StoredRecord));
      return { records, ...(page.nextCursor ? { nextCursor: page.nextCursor } : {}) };
    });
  }

  /** A user operation allowed in simulated mode only, while its real form is not agreed (OI-F014-01; DEC-F016-CR09). */
  private async runSimulatedOnly<T>(operation: string, context: CallContext, work: () => Promise<T>): Promise<ConnectorResult<T>> {
    const refusal = context.identity.kind !== "signed-in" ? makeFailure("forbidden")
      : this.settings.mode !== "simulated" ? makeFailure("unavailable") : undefined;
    return this.runChecked(operation, context, refusal, work);
  }

  /**
   * The directory sync's upsert of one hub user's internal person (FR-023, RS-18; ADR-F014-03). It first creates the
   * person with the fixed values; if the hub user already has one (412), it changes the directory fields only. Any
   * context but one made by createDirectorySyncCallContext is refused `not_allowed` before a request is built.
   */
  public async writeInternalPerson(context: DirectorySyncCallContext, person: InternalPersonFields): Promise<ConnectorResult<{ id: string; version: string }>> {
    const refusal = isDirectorySyncCallContext(context) ? undefined : makeFailure("not_allowed");
    return this.runChecked("writeInternalPerson", context, refusal, async () => {
      if (!isRecordId(person?.hubUser)) refuse("hubUser");
      const sender: CallContext = { identity: context.identity, userToken: context.directorySyncToken, requestContext: context.requestContext };
      const path = `${DATA_API_PATH}/${entitySetOf("person")}(srih_hubuser=${person.hubUser})`;
      const directory = toWriteBody("person", this.approvedFields("person", directoryFieldsOf(person)));
      const fixed = toWriteBody("person", {
        personType: "internal", scope: "hub-wide", sensitivity: "general", source: "directory", verified: true,
        responsiblePerson: person.hubUser, hubUser: person.hubUser,
      });
      const send = (headers: Record<string, string>, body: Json): Promise<VendorReply> =>
        this.guarded(isRepeatableForWrite, () => this.attempt(sender, { method: "PATCH", path, headers, body }, "person"));
      let reply: VendorReply;
      try {
        reply = await send({ "If-None-Match": "*" }, { ...directory, ...fixed });
      } catch (error) {
        // 412: the hub user already has an internal person, so this is a change of its directory fields.
        if (!isConnectorFailure(error) || error.category !== "conflict") throw error;
        reply = await send({ "If-Match": "*" }, directory);
      }
      const id = /\(([0-9a-f-]{36})\)$/i.exec(String(reply.headers["odata-entityid"] ?? ""))?.[1];
      const version = reply.headers.etag;
      if (!id || typeof version !== "string") return refuse();
      return { id, version };
    });
  }

  // ----- F-020 CR-F020-01 / RS-28: the AI Suggestion log writer -----

  /**
   * Creates the rows of one proposal, all or none: one row on its own, two or more as one change set. Any context but one
   * made by createAiLogWriterCallContext is refused `not_allowed` before a request is built, and outside simulated mode the
   * writer is `unavailable` until a person has run T-SBX-03 against the real store (WVR-F020-01).
   */
  public async createAiSuggestionRows(context: AiLogWriterCallContext, rows: NewAiSuggestionRow[]): Promise<ConnectorResult<{ written: number }>> {
    const refusal = !isAiLogWriterCallContext(context) ? makeFailure("not_allowed") : this.settings.mode !== "simulated" ? makeFailure("unavailable") : undefined;
    return this.runChecked("createAiSuggestionRows", context, refusal, async () => {
      requireWithin(rows?.length, 1, MAX_AI_LOG_ROWS, "rows");
      const sender: CallContext = { identity: context.identity, userToken: context.aiLogWriterToken, requestContext: context.requestContext };
      const writes = rows.map(({ id, ...fields }): ChangeSetWrite => ({ action: "create", table: "ai-suggestion", id, fields }));
      if (writes.length === 1) {
        const [{ id, fields }] = writes as Array<Extract<ChangeSetWrite, { action: "create" }>>;
        const body = toWriteBody("ai-suggestion", this.approvedFields("ai-suggestion", fields));
        await this.write(sender, "ai-suggestion", id, {
          method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf("ai-suggestion")}(${id})`, headers: { "If-None-Match": "*" }, body,
        }, body);
      } else {
        const requests = writes.map((write, index) => this.changeSetRequestOf(write, index));
        const reply = await this.guarded(isRepeatableForWrite, () => this.attempt(sender, { method: "POST", path: `${DATA_API_PATH}/$batch`, body: { requests } }));
        this.checkAgainstContract("ChangeSetResponse", reply.body);
      }
      return { written: rows.length };
    });
  }

  /**
   * Sets the outcome of rows of the log, all or none (RS-28b). `If-Match: *` says "a row that is there": the writer reads no
   * row (RS-28d), so it holds no version, and a write must never create a row it names. The store refuses a row whose outcome
   * is already set (409), so a second set changes nothing. Guarded like the create: a context made by createAiLogWriterCallContext
   * and simulated mode only, until a person has run T-SBX-03 (WVR-F020-01).
   */
  public async setAiSuggestionOutcomes(context: AiLogWriterCallContext, outcomes: AiSuggestionOutcome[]): Promise<ConnectorResult<{ written: number }>> {
    const refusal = !isAiLogWriterCallContext(context) ? makeFailure("not_allowed") : this.settings.mode !== "simulated" ? makeFailure("unavailable") : undefined;
    return this.runChecked("setAiSuggestionOutcomes", context, refusal, async () => {
      requireWithin(outcomes?.length, 1, MAX_AI_LOG_ROWS, "outcomes");
      const sender: CallContext = { identity: context.identity, userToken: context.aiLogWriterToken, requestContext: context.requestContext };
      const writes = outcomes.map(({ id, action, targetRecord, emptied, user, time }): ChangeSetWrite => ({
        action: "update", table: "ai-suggestion", id, version: "*",
        changes: {
          action, ...(targetRecord !== undefined && { targetRecord }), ...(emptied && { suggestedValue: "", sources: "" }),
          ...(user !== undefined && { user }), ...(time !== undefined && { time }),
        },
      }));
      if (writes.length === 1) {
        const [{ id, changes }] = writes as Array<Extract<ChangeSetWrite, { action: "update" }>>;
        const body = toWriteBody("ai-suggestion", this.approvedFields("ai-suggestion", changes));
        await this.write(sender, "ai-suggestion", id, { method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf("ai-suggestion")}(${id})`, headers: { "If-Match": "*" }, body }, body);
      } else {
        const requests = writes.map((write, index) => this.changeSetRequestOf(write, index));
        const reply = await this.guarded(isRepeatableForWrite, () => this.attempt(sender, { method: "POST", path: `${DATA_API_PATH}/$batch`, body: { requests } }));
        this.checkAgainstContract("ChangeSetResponse", reply.body);
      }
      return { written: outcomes.length };
    });
  }

  // ----- F-021 CR-F021-06 / RS-23: the commitment reminder check's reads (read only, two steps) -----

  /**
   * Runs one reminder read: refused `not_allowed` before a request is built unless the context was made by
   * createReminderCheckCallContext, and `unavailable` outside simulated mode until a person sets and checks the store role
   * in sandbox (OI-F021-01). The work is given the context as a plain caller whose token is the reminder check's own.
   */
  private async runReminderRead<T>(operation: string, context: ReminderCheckCallContext, work: (sender: CallContext) => Promise<T>): Promise<ConnectorResult<T>> {
    const refusal = !isReminderCheckCallContext(context) ? makeFailure("not_allowed") : this.settings.mode !== "simulated" ? makeFailure("unavailable") : undefined;
    return this.runChecked(operation, context, refusal, () => work({ identity: context.identity, userToken: context.reminderCheckToken, requestContext: context.requestContext }));
  }

  /** Step 1: every open or in-progress commitment's reminder facts (the listed columns and nothing else). */
  public async readReminderFacts(context: ReminderCheckCallContext): Promise<ConnectorResult<ReminderFacts[]>> {
    return this.runReminderRead("readReminderFacts", context, async (sender) => {
      const found: ReminderFacts[] = [];
      for (const status of ["open", "in-progress"]) {
        let cursor: string | undefined;
        do {
          const page = await this.readPage(sender, "commitment", {
            $select: selectOf("commitment", REMINDER_FACT_FIELDS), $filter: equalsTerm("commitment", "status", status), ...(cursor ? { $skiptoken: cursor } : {}),
          }, `odata.maxpagesize=${MAX_PAGE_SIZE}`);
          found.push(...page.entries.map((entry) => withStoredDefaults("commitment", REMINDER_FACT_FIELDS, fromRow("commitment", entry)) as unknown as ReminderFacts));
          cursor = page.nextCursor;
        } while (cursor);
      }
      return uniqueById(found as unknown as StoredRecord[]) as unknown as ReminderFacts[];
    });
  }

  /** Step 1: the hub user ids of the people a commitment names as informed. */
  public async readReminderInformed(context: ReminderCheckCallContext, commitmentId: string): Promise<ConnectorResult<string[]>> {
    return this.runReminderRead("readReminderInformed", context, (sender) => this.readNamedHubUsers(sender, commitmentId, "informed"));
  }

  /** Step 1 (F-032 CR-F032-03, FS-COM-02): the hub user ids of the people a commitment names as consulted. */
  public async readReminderConsulted(context: ReminderCheckCallContext, commitmentId: string): Promise<ConnectorResult<string[]>> {
    return this.runReminderRead("readReminderConsulted", context, (sender) => this.readNamedHubUsers(sender, commitmentId, "consulted"));
  }

  /** The hub user ids of the people a commitment names under one relationship, and nothing else about them. */
  private async readNamedHubUsers(sender: CallContext, commitmentId: string, relationship: "informed" | "consulted"): Promise<string[]> {
    if (!isRecordId(commitmentId)) refuse("id");
    const related = relatedOf("commitment", relationship);
    if (!related) refuse("relationship");
    const page = await this.readPage(sender, related.relatedTable, { $select: selectOf(related.relatedTable, ["hubUser"]) }, `odata.maxpagesize=${MAX_PAGE_SIZE}`,
      `${DATA_API_PATH}/${entitySetOf("commitment")}(${commitmentId})/${related.navigation}`);
    return page.entries.flatMap((entry) => {
      const hubUser = (fromRow(related.relatedTable, entry) as { hubUser?: unknown }).hubUser;
      return typeof hubUser === "string" ? [hubUser] : [];
    });
  }

  /** Step 1: the text of the setting row `commitment.reminders`, or nothing when the store has no such row. */
  public async readReminderSetting(context: ReminderCheckCallContext): Promise<ConnectorResult<string | undefined>> {
    return this.runReminderRead("readReminderSetting", context, async (sender) => {
      const page = await this.readPage(sender, "setting", {
        $select: selectOf("setting", ["key", "value"]), $filter: equalsTerm("setting", "key", REMINDER_SETTING_KEY),
      }, "odata.maxpagesize=2");
      const value = (fromRow("setting", page.entries[0] ?? {}) as { value?: unknown }).value;
      return typeof value === "string" ? value : undefined;
    });
  }

  /** Step 2: the titles of the given commitments. The store gives a title for a general commitment only; any other is refused. */
  public async readReminderTitles(context: ReminderCheckCallContext, commitmentIds: string[]): Promise<ConnectorResult<Record<string, string>>> {
    return this.runReminderRead("readReminderTitles", context, async (sender) => {
      if (!Array.isArray(commitmentIds) || commitmentIds.some((id) => !isRecordId(id))) refuse("id");
      const titles: Record<string, string> = {};
      // At most a hundred ids in one filter (the store's limit on a list of values).
      for (let start = 0; start < commitmentIds.length; start += MAX_PAGE_SIZE) {
        const chunk = commitmentIds.slice(start, start + MAX_PAGE_SIZE);
        const page = await this.readPage(sender, "commitment", {
          $select: selectOf("commitment", ["title"]), $filter: inTerm("commitment", "id", chunk),
        }, `odata.maxpagesize=${MAX_PAGE_SIZE}`);
        for (const entry of page.entries) {
          const row = fromRow("commitment", entry) as { id?: string; title?: string };
          if (typeof row.id === "string" && typeof row.title === "string") titles[row.id] = row.title;
        }
      }
      return titles;
    });
  }

  // ----- F-032 CR-F032-01 / RS-47 to RS-49, RS-51: the notification job's reads, claim and reminder create -----

  /**
   * Runs one notification job call: refused `not_allowed` before a request is built unless the context was made by
   * createNotificationJobCallContext, and `unavailable` outside simulated mode until a person sets and checks the store role
   * in sandbox (the sandbox hand-off of CR-F032-01). The work is given the context as a plain caller with the job's own token.
   */
  private async runNotificationJob<T>(operation: string, context: NotificationJobCallContext, work: (sender: CallContext) => Promise<T>): Promise<ConnectorResult<T>> {
    const refusal = !isNotificationJobCallContext(context) ? makeFailure("not_allowed") : this.settings.mode !== "simulated" ? makeFailure("unavailable") : undefined;
    return this.runChecked(operation, context, refusal, () => work({ identity: context.identity, userToken: context.notificationJobToken, requestContext: context.requestContext }));
  }

  /** Every row the job works on, as the listed columns and the version a claim must send. */
  public async readNotificationWork(context: NotificationJobCallContext): Promise<ConnectorResult<NotificationWorkRow[]>> {
    return this.runNotificationJob("readNotificationWork", context, async (sender) => {
      const rows: NotificationWorkRow[] = [];
      let cursor: string | undefined;
      do {
        const page = await this.readPage(sender, "notification", {
          $select: selectOf("notification", NOTIFICATION_WORK_FIELDS), ...(cursor ? { $skiptoken: cursor } : {}),
        }, `odata.maxpagesize=${MAX_PAGE_SIZE}`);
        rows.push(...page.entries.map((entry) => fromRow("notification", entry) as unknown as NotificationWorkRow));
        cursor = page.nextCursor;
      } while (cursor);
      return uniqueById(rows as unknown as StoredRecord[]) as unknown as NotificationWorkRow[];
    });
  }

  /** The one conditional claim of RS-49: the row's version goes in `If-Match`, so a changed row is `conflict` and is not sent twice. */
  public async claimNotification(context: NotificationJobCallContext, id: string, version: string, claim: NotificationClaim): Promise<ConnectorResult<{ version: string }>> {
    return this.runNotificationJob("claimNotification", context, async (sender) => {
      if (!isRecordId(id)) refuse("id");
      const body = toWriteBody("notification", this.approvedFields("notification", { ...claim }));
      const reply = await this.write(sender, "notification", id, {
        method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf("notification")}(${id})`, headers: { "If-Match": version }, body,
      }, body);
      return { version: await this.versionAfterWrite(sender, "notification", id, reply) };
    });
  }

  /** Raises one commitment reminder under its once-only id: no raising user, state `pending`; a second create is `conflict`. */
  public async createReminderNotification(context: NotificationJobCallContext, row: NewReminderNotification): Promise<ConnectorResult<{ version: string }>> {
    return this.runNotificationJob("createReminderNotification", context, async (sender) => {
      if (!isRecordId(row.id) || !isRecordId(row.record) || !isRecordId(row.recipient)) refuse("id");
      const fields = {
        eventKey: row.eventKey, kind: "commitment-reminder", recordTable: "commitment", record: row.record, recipient: row.recipient,
        raisedBy: null, raisedOn: row.raisedOn, teamsState: "pending",
      };
      const body = toWriteBody("notification", this.approvedFields("notification", fields));
      const reply = await this.write(sender, "notification", row.id, {
        method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf("notification")}(${row.id})`, headers: { "If-None-Match": "*" }, body,
      }, body);
      return { version: await this.versionAfterWrite(sender, "notification", row.id, reply) };
    });
  }

  /** The Teams choices of the recipients of the rows the job is working on (the store limits the rows, RS-51). */
  public async readTeamsChoices(context: NotificationJobCallContext): Promise<ConnectorResult<TeamsChoiceRow[]>> {
    return this.runNotificationJob("readTeamsChoices", context, async (sender) => {
      const choices: TeamsChoiceRow[] = [];
      let cursor: string | undefined;
      do {
        const page = await this.readPage(sender, "notification-choice", {
          $select: selectOf("notification-choice", ["user", "kind", "teams"]), ...(cursor ? { $skiptoken: cursor } : {}),
        }, `odata.maxpagesize=${MAX_PAGE_SIZE}`);
        choices.push(...page.entries.map((entry) => {
          const { user, kind, teams } = fromRow("notification-choice", entry) as unknown as TeamsChoiceRow;
          return { user, kind, teams };
        }));
        cursor = page.nextCursor;
      } while (cursor);
      return choices;
    });
  }

  // ----- F-045 CR-F045-02 / RS-52 to RS-54: the policy watch read's three operations -----

  /**
   * Runs one watch operation: refused `not_allowed` before a request is built unless the context was made by
   * createPolicyWatchCallContext, and `unavailable` outside simulated mode until the watch tables and the listed identity exist
   * in the real store (DEC-F005-02, OI-F045-SVC). The work gets a plain caller whose token is the watch read's own.
   */
  private async runWatchOperation<T>(operation: string, context: PolicyWatchCallContext, work: (sender: CallContext) => Promise<T>): Promise<ConnectorResult<T>> {
    const refusal = !isPolicyWatchCallContext(context) ? makeFailure("not_allowed") : this.settings.mode !== "simulated" ? makeFailure("unavailable") : undefined;
    return this.runChecked(operation, context, refusal, () => work({ identity: context.identity, userToken: context.policyWatchToken, requestContext: context.requestContext }));
  }

  /** The one stored row of a watch table that has these key terms, or nothing. The store allows no other list filter (RS-52). */
  private async findWatchRow(sender: CallContext, table: "watch-item" | "watch-read-position", terms: string[], fields: readonly string[]): Promise<Json | undefined> {
    const page = await this.readPage(sender, table, { $select: selectOf(table, fields), $filter: terms.join(" and ") }, "odata.maxpagesize=2");
    return page.entries[0];
  }

  public async readWatchState(
    context: PolicyWatchCallContext, sourceId: string, sourceItemIds: readonly string[],
  ): Promise<ConnectorResult<{ position?: StoredReadPosition; items: readonly StoredWatchItemKey[] }>> {
    return this.runWatchOperation("readWatchState", context, async (sender) => {
      if (!isSourceId(sourceId)) refuse("sourceId");
      if (!Array.isArray(sourceItemIds) || sourceItemIds.length > MAX_WATCH_STATE_ITEMS || !sourceItemIds.every(isSourceItemId)) refuse("sourceItemIds");
      const stored = await this.findWatchRow(sender, "watch-read-position", [
        equalsTerm("watch-read-position", "sourceId", sourceId), equalsTerm("watch-read-position", "feed", "policy_items"),
      ], READ_POSITION_FIELDS);
      const items: StoredWatchItemKey[] = [];
      for (const sourceItemId of new Set(sourceItemIds)) {
        const row = await this.findWatchRow(sender, "watch-item", [equalsTerm("watch-item", "sourceId", sourceId), equalsTerm("watch-item", "sourceItemId", sourceItemId)], ["sourceId", "sourceItemId"]);
        const id = row === undefined ? undefined : (fromRow("watch-item", row) as { id?: string }).id;
        if (typeof id === "string") items.push({ id, sourceItemId });
      }
      return { ...(stored === undefined ? {} : { position: storedPositionOf(fromRow("watch-read-position", stored)) }), items };
    });
  }

  public async upsertWatchItem(context: PolicyWatchCallContext, item: WatchItemWrite): Promise<ConnectorResult<{ id: string; created: boolean }>> {
    return this.runWatchOperation("upsertWatchItem", context, async (sender) => {
      const fields = checkedWatchItem(item);
      const keyTerms = [equalsTerm("watch-item", "sourceId", item.sourceId), equalsTerm("watch-item", "sourceItemId", item.sourceItemId)];
      const update = async (id: string, stored?: Record<string, unknown>): Promise<{ id: string; created: boolean }> => {
        const changes = pickDefined(fields, WATCH_ITEM_CHANGEABLE_FIELDS);
        // A read that finds the item as it is changes nothing and writes nothing, so the store's change history gains no entry
        // (T-HIST-01). `lastSeenAt` alone is not a change: it would add one entry to every item at every read.
        const differs = Object.entries(changes).some(([name, value]) => name !== "lastSeenAt" && JSON.stringify(stored?.[name]) !== JSON.stringify(value));
        if (stored !== undefined && !differs) return { id, created: false };
        const body = toWriteBody("watch-item", this.approvedFields("watch-item", changes));
        await this.write(sender, "watch-item", id, { method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf("watch-item")}(${id})`, headers: { "If-Match": "*" }, body }, body);
        return { id, created: false };
      };
      // The stored values come with the key, so an item that has not changed is left alone.
      const existing = await this.findWatchRow(sender, "watch-item", keyTerms, ["sourceId", "sourceItemId", ...WATCH_ITEM_CHANGEABLE_FIELDS]);
      const stored = existing === undefined ? undefined : (fromRow("watch-item", existing) as Record<string, unknown>);
      const existingId = stored?.id;
      if (typeof existingId === "string") return update(existingId, stored);
      const id = randomUUID();
      const body = toWriteBody("watch-item", this.approvedFields("watch-item", fields));
      try {
        await this.write(sender, "watch-item", id, { method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf("watch-item")}(${id})`, headers: { "If-None-Match": "*" }, body }, body);
        return { id, created: true };
      } catch (error) {
        // A second writer stored the same source item between our read and our create (RS-54, 412): read again and update it.
        if (!(isConnectorFailure(error) && error.category === "conflict")) throw error;
        const raced = await this.findWatchRow(sender, "watch-item", keyTerms, ["sourceId", "sourceItemId"]);
        const racedId = raced === undefined ? undefined : (fromRow("watch-item", raced) as { id?: string }).id;
        if (typeof racedId !== "string") throw error;
        return update(racedId);
      }
    });
  }

  public async saveReadPosition(context: PolicyWatchCallContext, position: StoredReadPosition): Promise<ConnectorResult<void>> {
    return this.runWatchOperation("saveReadPosition", context, async (sender) => {
      const fields = checkedReadPosition(position);
      const keyTerms = [equalsTerm("watch-read-position", "sourceId", position.sourceId), equalsTerm("watch-read-position", "feed", "policy_items")];
      const existing = await this.findWatchRow(sender, "watch-read-position", keyTerms, ["sourceId", "feed"]);
      const existingId = existing === undefined ? undefined : (fromRow("watch-read-position", existing) as { id?: string }).id;
      const entitySet = entitySetOf("watch-read-position");
      if (typeof existingId === "string") {
        // A success clears the failure category of the attempt before it. Scope and sensitivity are fixed at create (RS-53).
        const changes = pickDefined({ ...fields, ...(position.lastOutcome === "succeeded" ? { lastFailureCategory: "" } : {}) }, READ_POSITION_CHANGEABLE_FIELDS);
        const body = toWriteBody("watch-read-position", this.approvedFields("watch-read-position", changes));
        await this.write(sender, "watch-read-position", existingId, { method: "PATCH", path: `${DATA_API_PATH}/${entitySet}(${existingId})`, headers: { "If-Match": "*" }, body }, body);
        return;
      }
      const id = randomUUID();
      const body = toWriteBody("watch-read-position", this.approvedFields("watch-read-position", fields));
      await this.write(sender, "watch-read-position", id, { method: "PATCH", path: `${DATA_API_PATH}/${entitySet}(${id})`, headers: { "If-None-Match": "*" }, body }, body);
    });
  }

  // ----- the scope change (F-006 RS-14) -----

  /**
   * Moves a no-parent record to another team scope or level, with its children and links, in one store step that
   * also writes the `scope-change` access log entry (FR-013, FR-014). Sent once and never repeated: a conflict, a
   * timeout or a throttled reply comes back at once. After a timeout or a throttle the caller cannot know whether
   * the change was applied, and says so (outcome unknown).
   */
  public async changeScopeAndSensitivity(
    context: CallContext, table: TableName, id: string, version: string,
    // Wider than ScopeChangeTarget on purpose: the target comes from a request, so a non-team scope is refused here.
    target: { scope: string; sensitivity: string }, log: { requestId: string; detail?: string },
  ): Promise<ConnectorResult<ScopeChangeResult>> {
    return this.runOnTables("changeScopeAndSensitivity", context, [table], async () => {
      requireTable(table);
      if (!SCOPE_CHANGE_TARGETS.includes(target?.scope)) refuse("scope");
      if (!COUNTABLE_SENSITIVITIES.includes(target?.sensitivity)) refuse("sensitivity");
      const body = {
        Scope: target.scope, Sensitivity: target.sensitivity, LogRequestId: log.requestId,
        ...(log.detail === undefined ? {} : { LogDetail: log.detail }),
      };
      const reply = await this.guarded(() => false, () => this.attempt(context, {
        method: "POST", path: `${DATA_API_PATH}/${entitySetOf(table)}(${id})/${SCOPE_CHANGE_ACTION}`,
        headers: { "If-Match": version }, body,
      }, table));
      return scopeChangeReplyOf(reply.body);
    });
  }

  // ----- the three position actions (F-022 CR-F022-03; record-store-delta.md section 2) -----

  /** Whether the position has an open version the caller cannot see. A read, so retried like every read. */
  public async openVersionState(context: CallContext, positionId: string, log: PositionActionLog): Promise<ConnectorResult<OpenVersionState>> {
    return this.runOnTables("openVersionState", context, ["position"], async () => {
      const reply = await this.call(context, this.actionRequestOf("openVersionState", positionId, undefined, log), "position");
      return openVersionStateOf(reply.body);
    });
  }

  /** Sets aside an open Draft the caller cannot see. Resent once, and only when the store did not apply it. */
  public async discardOpenDraft(context: CallContext, positionId: string, version: string, log: PositionActionLog): Promise<ConnectorResult<{ discarded: true }>> {
    return this.runOnTables("discardOpenDraft", context, ["position"], async () => {
      const reply = await this.sendAction(context, this.actionRequestOf("discardOpenDraft", positionId, undefined, log, version));
      if (JSON.stringify(Object.keys((reply.body ?? {}) as Json)) !== '["Discarded"]' || (reply.body as Json).Discarded !== true) return refuse();
      return { discarded: true as const };
    });
  }

  /** One lifecycle change, all or nothing. A decision the store refuses comes back as `refused` with its reason, and is never retried. */
  public async changePositionState(
    context: CallContext, positionId: string, request: PositionStateRequest, ifMatch: string, log: PositionActionLog,
  ): Promise<ConnectorResult<PositionStateResult>> {
    return this.runOnTables("changePositionState", context, ["position"], async () => {
      const reply = await this.sendAction(context, this.actionRequestOf("changePositionState", positionId, stateBodyOf(request), log, ifMatch));
      return positionStateOf(reply.body);
    });
  }

  /** The request of one action: the position's address, the action's name, the log values, and If-Match where the contract asks for it. */
  private actionRequestOf(
    action: keyof typeof POSITION_ACTIONS, positionId: string, inputs: Json | undefined, log: PositionActionLog, ifMatch?: string,
  ): CallSpec {
    if (!isRecordId(positionId)) refuse("id");
    if (typeof log?.requestId !== "string" || log.requestId.length < 1 || log.requestId.length > MAX_LOG_REQUEST_ID) refuse("requestId");
    if (action !== "openVersionState" && (typeof ifMatch !== "string" || ifMatch === "")) refuse("version");
    return {
      method: "POST", path: `${DATA_API_PATH}/${entitySetOf("position")}(${positionId})/${POSITION_ACTIONS[action]}`,
      ...(ifMatch === undefined ? {} : { headers: { "If-Match": ifMatch } }),
      body: { ...inputs, LogRequestId: log.requestId, ...(log.detail === undefined ? {} : { LogDetail: log.detail }) },
    };
  }

  /** A write action: resent once when the store did not apply it (unavailable, throttled), never after a time-out. */
  private async sendAction(context: CallContext, spec: CallSpec): Promise<VendorReply> {
    return this.guarded(isRepeatableForWrite, () => this.attempt(context, spec, "position"), ACTION_RESEND_LIMIT);
  }

  // ----- the two service operations (F-006; constitution 1.2.0 P6, DEC-F006-20) -----

  /**
   * Appends one access log entry as the backend service identity (AM-13). The entry's `id` is the BFF's
   * logEntryId and is written as `srih_accesslogentryid`, so each security event names its exact entry. The store
   * sets the time and the writer. A timed-out create is not repeated here: it may have been applied, and the BFF's
   * bounded queue decides what happens next.
   */
  public async appendAccessLogEntry(context: ServiceCallContext, entry: AccessLogEntryInput): Promise<ConnectorResult<{ id: string }>> {
    return this.runAsService("appendAccessLogEntry", context, async () => {
      if (typeof entry?.id !== "string" || entry.id === "") refuse("id");
      const body = accessLogBodyOf(entry);
      this.checkAgainstContract("AccessLogEntryCreate", body);
      await this.guarded(isRepeatableForWrite, () => this.attempt(asSender(context), {
        method: "POST", path: `${DATA_API_PATH}/${ACCESS_LOG_ENTITY_SET}`, body,
      }));
      return { id: entry.id };
    });
  }

  /**
   * Counts the records of one table in one (scope, sensitivity) cell as the backend service identity, for the
   * impact preview (R-12, DEC-F006-12). It asks for `$count` only: no row, no column and no id is returned.
   * It is a read, so a timeout or a throttle is retried like every other read.
   */
  public async countRecords(context: ServiceCallContext, table: TableName, cell: CountCell): Promise<ConnectorResult<number>>;
  /**
   * F-034 CR-04: the same count-only read with a CountQuery. Only the tables of COUNTABLE_TABLES may be counted, and the
   * query is checked before any call. The request is `$count` with a `$filter`: no row, column or id is asked for.
   */
  public async countRecords(context: ServiceCallContext, table: TableName, query: CountQuery): Promise<ConnectorResult<number>>;
  public async countRecords(context: ServiceCallContext, table: TableName, cellOrQuery: CountCell | CountQuery): Promise<ConnectorResult<number>> {
    return this.runAsService("countRecords", context, async () => {
      requireTable(table);
      if (this.settings.mode !== "simulated" && isSimulatedOnlyTable(table)) throw makeFailure("unavailable");
      if (typeof cellOrQuery !== "object" || cellOrQuery === null) refuse();
      const filter = isCountCell(cellOrQuery) ? this.cellFilterOf(cellOrQuery) : this.queryFilterOf(table, cellOrQuery);
      const reply = await this.call(asSender(context), {
        method: "GET", path: `${DATA_API_PATH}/${entitySetOf(table)}/$count`, query: { $filter: filter },
      }, table);
      return countOf(reply.body);
    });
  }

  /** The filter of F-006's impact preview: one scope and one level, both checked. */
  private cellFilterOf(cell: CountCell): string {
    if (!COUNTABLE_SCOPES.includes(cell?.scope)) refuse("scope");
    if (!COUNTABLE_SENSITIVITIES.includes(cell?.sensitivity)) refuse("sensitivity");
    return countFilterOf(cell.scope, cell.sensitivity);
  }

  /** The filter of a CountQuery; a table outside the allowed list or a malformed query is bad_data (FieldError). */
  private queryFilterOf(table: TableName, query: CountQuery): string {
    if (!COUNTABLE_TABLES.includes(table)) refuse();
    return countQueryFilterOf(table, query);
  }

  /**
   * F-034 CR-04: records that a user held a business role in a week, or opened the hub, as the backend service
   * identity. Create only (constitution P6): the id comes from the week, the user and the mark kind, so a mark made
   * twice is one row. The store answers the second create with 412, and that means "already marked", which is success.
   * There is no operation to change or remove a mark.
   */
  public async markWeeklyActivity(context: ServiceCallContext, mark: UsageMark): Promise<ConnectorResult<{ id: string }>> {
    return this.runAsService("markWeeklyActivity", context, async () => {
      checkUsageMark(mark);
      const id = usageMarkIdOf(mark);
      const body = toWriteBody("weekly-activity", { weekStart: mark.weekStart, user: mark.user, mark: mark.mark });
      try {
        await this.guarded(isRepeatableForWrite, () => this.attempt(asSender(context), {
          method: "PATCH", path: `${DATA_API_PATH}/${entitySetOf("weekly-activity")}(${id})`, headers: { "If-None-Match": "*" }, body,
        }, "weekly-activity"));
      } catch (error) {
        // A 412 is the store saying the mark is already there: the same three values were marked before.
        if (!(isConnectorFailure(error) && error.category === "conflict")) throw error;
      }
      return { id };
    });
  }

  /**
   * One page of access log entries for the compliance reviewer (F-006 RS-15), oldest first. Called as the signed-in
   * user: the store refuses anyone without compliance_reviewer (forbidden), and a service identity is refused here
   * before any call, as for every user operation (DEC-F006-20). Each row is checked against the overlay contract.
   */
  public async listAccessLogEntries(context: CallContext, query: AccessLogListQuery): Promise<ConnectorResult<AccessLogEntryPage>> {
    return this.run("listAccessLogEntries", context, async () => {
      requireWithin(query.pageSize, 1, MAX_PAGE_SIZE, "pageSize");
      const filter = accessLogFilterOf(query);
      const reply = await this.call(context, {
        method: "GET", path: `${DATA_API_PATH}/${ACCESS_LOG_ENTITY_SET}`,
        query: {
          $orderby: ACCESS_LOG_ORDER, $top: String(query.pageSize ?? MAX_PAGE_SIZE),
          ...(filter === undefined ? {} : { $filter: filter }), ...(query.cursor ? { $skiptoken: query.cursor } : {}),
        },
      });
      const body = reply.body as Json | undefined;
      const rows = body?.value;
      if (!body || !Array.isArray(rows)) return refuse();
      for (const row of rows as Json[]) {
        // The columns the BFF wrote are checked against the create schema, and the two the store sets by type
        // (contract gap, see splitStoredLogRow).
        const { created, storeColumnsValid } = splitStoredLogRow(row);
        this.checkAgainstContract("AccessLogEntryCreate", created);
        if (!storeColumnsValid) refuse();
      }
      const nextCursor = tokenOf(body["@odata.nextLink"], "$skiptoken");
      return { entries: (rows as Json[]).map(accessLogEntryOfRow), ...(nextCursor ? { nextCursor } : {}) };
    });
  }

  // One page of a table: its entries checked against the contract, the cursor for the next page and, on the
  // last page of a change feed, the token to ask from next time.
  private async readPage(
    context: CallContext, table: TableName, query: Record<string, string>, prefer: string,
    // The address of the rows: the table's own, or (F-016) a record's related rows.
    path: string = `${DATA_API_PATH}/${entitySetOf(table)}`,
  ): Promise<{ entries: Json[]; nextCursor?: string; nextChangeToken?: string }> {
    const reply = await this.call(context, {
      method: "GET", path, query, headers: { Prefer: prefer },
    }, table);
    const body = reply.body as Json | undefined;
    const entries = body?.value;
    if (!body || !Array.isArray(entries)) return refuse();
    this.checkAgainstContract("RecordPage", { ...body, value: [] });
    for (const entry of entries as Json[]) {
      if (idOfDeletedEntry(entry)) this.checkAgainstContract("DeletedEntity", entry);
      else {
        // F-016: expanded topics are checked as topics, the rest as the table's own row.
        const { [topicsNavigationOf(table) ?? TOPICS_NAVIGATION_OF_INTERACTION]: topics, ...row } = entry;
        this.checkAgainstContract(schemaNameFor(table), withoutSecuredNulls(table, row));
        for (const topic of (topics ?? []) as Json[]) this.checkAgainstContract(schemaNameFor("topic"), topic);
      }
    }
    return {
      entries: entries as Json[],
      nextCursor: tokenOf(body["@odata.nextLink"], "$skiptoken"),
      nextChangeToken: tokenOf(body["@odata.deltaLink"], "$deltatoken"),
    };
  }
}

/** An interaction's topics, as the store names the relationship (the word used when a table has no topics of its own). */
const TOPICS_NAVIGATION_OF_INTERACTION = "srih_interaction_topic";
/** The columns read when a table's topics are expanded; `navigation` is `topicsNavigationOf(table)`. */
const topicsExpand = (navigation: string) => `${navigation}($select=${selectOf("topic", ["name", "active"])})`;

const COUNTABLE_SCOPES: readonly unknown[] = ["network", "retail-facing", "hub-wide", "network-and-retail-facing"];
const COUNTABLE_SENSITIVITIES: readonly unknown[] = ["general", "sensitive", "restricted"];
/** A scope change moves a record to one team scope only (CHK019). */
const SCOPE_CHANGE_TARGETS: readonly unknown[] = ["network", "retail-facing"];

const SCOPE_CHANGE_REPLY_KEYS = ["ChildrenReset", "LinksReset", "DocumentsHeld", "Version", "LogEntryId"];

/**
 * The bound action's reply: the new version, three counts and the id of the entry the store wrote. The contract
 * declares exactly these five properties (additionalProperties false), so any other one is refused.
 */
function scopeChangeReplyOf(body: unknown): ScopeChangeResult {
  const reply = (body ?? {}) as Json;
  if (Object.keys(reply).some((key) => !SCOPE_CHANGE_REPLY_KEYS.includes(key))) return refuse();
  const counts = [reply.ChildrenReset, reply.LinksReset, reply.DocumentsHeld];
  if (counts.some((count) => typeof count !== "number" || !Number.isInteger(count) || count < 0)) return refuse();
  if (typeof reply.Version !== "string" || typeof reply.LogEntryId !== "string") return refuse();
  return {
    version: reply.Version, childrenReset: reply.ChildrenReset as number, linksReset: reply.LinksReset as number,
    documentsHeld: reply.DocumentsHeld as number, logEntryId: reply.LogEntryId,
  };
}

// ----- F-022: what the three actions send and what they may answer -----

/** The contract's limit on `LogRequestId`. */
const MAX_LOG_REQUEST_ID = 64;
/** A write action is resent once at most (record-store-delta.md section 2, "Retries, one row per action"). */
const ACTION_RESEND_LIMIT = 1;

/** The inputs the store reads for each change, named as the contract names them. A change sends only its own inputs. */
function stateBodyOf(request: PositionStateRequest): Json {
  if (typeof request !== "object" || request === null) return refuse("change");
  const wanted = request as unknown as Json;
  const body: Json = { Change: wanted.change };
  const inputs: Array<[string, string]> = [["versionId", "VersionId"], ["submissionNumber", "SubmissionNumber"], ["comment", "Comment"], ["approver", "Approver"]];
  for (const [field, name] of inputs) if (wanted[field] !== undefined) body[name] = wanted[field];
  // F-032: the notifications the change raises go in the same action, named as the contract names them. An empty list is left out.
  const notifications = wanted.notifications as Array<Record<string, string>> | undefined;
  if (notifications !== undefined && notifications.length > 0) {
    body.Notifications = notifications.map((row) => ({
      Id: row.id, EventKey: row.eventKey, Kind: row.kind, Recipient: row.recipient, RaisedBy: row.raisedBy, RaisedOn: row.raisedOn,
    }));
  }
  return body;
}

/** An action's reply must hold exactly the contract's properties and nothing else, so a store that adds wording is refused. */
function hasOnlyKeys(reply: Json, allowed: readonly string[]): boolean {
  return Object.keys(reply).every((key) => allowed.includes(key));
}

function openVersionStateOf(body: unknown): OpenVersionState {
  const reply = (body ?? {}) as Json;
  if (!hasOnlyKeys(reply, ["Open", "VisibleToCaller", "OpenStatus", "CanDiscardUnseen"])) return refuse();
  if (typeof reply.Open !== "boolean" || typeof reply.VisibleToCaller !== "boolean" || typeof reply.CanDiscardUnseen !== "boolean") return refuse();
  // The status of an open version is told only to a caller who can see it.
  if (reply.OpenStatus !== undefined && (!reply.VisibleToCaller || (reply.OpenStatus !== "draft" && reply.OpenStatus !== "in-review"))) return refuse();
  return {
    open: reply.Open, visibleToCaller: reply.VisibleToCaller, canDiscardUnseen: reply.CanDiscardUnseen,
    ...(reply.OpenStatus === undefined ? {} : { openStatus: reply.OpenStatus as "draft" | "in-review" }),
  };
}

function positionStateOf(body: unknown): PositionStateResult {
  const reply = (body ?? {}) as Json;
  if (!hasOnlyKeys(reply, ["Version", "PositionVersion", "LogEntryId"])) return refuse();
  if (typeof reply.PositionVersion !== "string" || typeof reply.LogEntryId !== "string") return refuse();
  if (reply.Version !== undefined && typeof reply.Version !== "string") return refuse();
  return { positionVersion: reply.PositionVersion, logEntryId: reply.LogEntryId, ...(reply.Version === undefined ? {} : { version: reply.Version }) };
}

/**
 * The tables a list names as its target besides the one listed: a person's link list for a position is `link` with an
 * `artefact` filter that starts `position:`. Outside simulated mode that list is `unavailable`, never an empty one.
 */
function linkTargetsOf(table: TableName, query: ListQuery): string[] {
  if (table !== "link") return [];
  const named = [query.where?.artefact, ...(query.whereIn?.field === "artefact" ? query.whereIn.values : [])];
  return named.some(pointsAtPosition) ? ["position"] : [];
}

/** RS-15: the access log is append-only, so no change, archive or link to it is ever sent (NFR-DAT-02). */
function refuseAccessLogChange(table: unknown): void {
  if (table === "access-log-entry") throw makeFailure("bad_data", { ruleId: "RS-15" });
}

/**
 * The service identity sends its own token where a user's call sends the user's. The rate limiter keys on the
 * identity reference, so the service identity has its own allowance and never uses a user's.
 */
function asSender(context: ServiceCallContext): CallContext {
  return { identity: context.identity, userToken: context.serviceToken, requestContext: context.requestContext };
}

/** A `$count` reply is one whole number; the real store sends it as text, the fake as a number. */
function countOf(body: unknown): number {
  const count = typeof body === "string" && /^[0-9]{1,9}$/.test(body.trim()) ? Number(body.trim()) : body;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0) return refuse();
  return count;
}

function tokenOf(link: unknown, name: string): string | undefined {
  return typeof link === "string" ? (new URL(link).searchParams.get(name) ?? undefined) : undefined;
}

// A change-feed entry is a record, or a notice that a record left the view (it was archived).
function changeEntryOf(table: TableName, entry: Json): StoredRecord {
  const removedId = idOfDeletedEntry(entry);
  return removedId ? ({ id: removedId, version: "" } as StoredRecord) : (fromRow(table, entry) as StoredRecord);
}

/** The directory fields of an internal person (RS-18), by canonical name, leaving out any the directory did not give. */
function directoryFieldsOf(person: InternalPersonFields): RecordFields {
  const fields: RecordFields = {
    givenName: person.givenName, familyName: person.familyName, positionTitle: person.positionTitle,
    branch: person.branch, workEmail: person.workEmail, workPhone: person.workPhone, personStatus: person.personStatus,
  };
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
}

// ----- F-045: the field lists and checks of the policy watch read -----

/** The columns of a read position the watch read asks for (data-model 1.6). */
const READ_POSITION_FIELDS = [
  "sourceId", "feed", "since", "seenAtSince", "lastSuccessAt", "lastAttemptAt", "lastOutcome", "lastFailureCategory", "scope", "sensitivity",
] as const;
/** The columns of a read position an update may carry: the key, scope and sensitivity are fixed at create (RS-53). */
const READ_POSITION_CHANGEABLE_FIELDS = ["since", "seenAtSince", "lastSuccessAt", "lastAttemptAt", "lastOutcome", "lastFailureCategory"] as const;
const WATCH_ITEM_FIELDS: ReadonlySet<string> = new Set([...WATCH_ITEM_CHANGEABLE_FIELDS, "sourceId", "sourceItemId", "scope", "sensitivity", "responsiblePerson"]);

/** The named fields of a record that hold a value; an absent field is left out, never sent as empty. */
function pickDefined(fields: Record<string, unknown>, names: readonly string[]): RecordFields {
  return Object.fromEntries(names.filter((name) => fields[name] !== undefined).map((name) => [name, fields[name]])) as RecordFields;
}

/** The fields of a watch item to write, after refusing a field the data model does not list or a key outside its form. */
function checkedWatchItem(item: WatchItemWrite): RecordFields {
  if (typeof item !== "object" || item === null) refuse();
  const unknown = Object.keys(item).find((name) => !WATCH_ITEM_FIELDS.has(name));
  if (unknown !== undefined) refuse(unknown);
  if (!isSourceId(item.sourceId)) refuse("sourceId");
  if (!isSourceItemId(item.sourceItemId)) refuse("sourceItemId");
  return pickDefined(item as unknown as Record<string, unknown>, Object.keys(item));
}

/** The fields of a read position to write, after the same checks. */
function checkedReadPosition(position: StoredReadPosition): RecordFields {
  if (typeof position !== "object" || position === null) refuse();
  const unknown = Object.keys(position).find((name) => !(READ_POSITION_FIELDS as readonly string[]).includes(name));
  if (unknown !== undefined) refuse(unknown);
  if (!isSourceId(position.sourceId)) refuse("sourceId");
  if (position.feed !== "policy_items") refuse("feed");
  return pickDefined(position as unknown as Record<string, unknown>, Object.keys(position));
}

/** A stored read position as the port gives it: empty and missing fields are left out. */
function storedPositionOf(row: unknown): StoredReadPosition {
  const fields = row as Record<string, unknown>;
  return Object.fromEntries(
    READ_POSITION_FIELDS.filter((name) => fields[name] !== undefined && fields[name] !== null && fields[name] !== "").map((name) => [name, fields[name]]),
  ) as unknown as StoredReadPosition;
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
