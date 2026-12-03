// AccessControlledRecords (T048, T059; FR-002, FR-003, FR-006, FR-008 to FR-010, FR-015, FR-029, FR-035;
// contracts/access-model-port.md section 3): the only way BFF code reaches records. It wraps F-005's
// RecordsGateway.forUser. For each request it reads the access settings, works out the user's access from the token's
// groups (accessOf) and decides (decideAction) before the store is asked to change anything. A refusal writes a
// `refused` entry with the backend service identity and sends `access.denied` with `door=backend-for-frontend;...`.
//
// The store also enforces scope, clearance and column security as the user. Every row it returns is checked again
// here with the hub's own rule (the second check, research R-01): a row the hub would not show is dropped and written
// as one payload-free `access.mismatch` diagnostic, and every hidden field is returned as null.
//
// Logging, in the order of port section 3 (T088): a read is logged after masking when loggedReadOf says so (a
// restricted record, a ring-fenced scope or an opened opinion field), and the entry is written before the reply; if
// it cannot be written the reply is log_unavailable, except for a general read, whose entry is held (AM-14). An
// export is always logged. A change writes its entry before the store call (nothing is sent if that fails) and a
// `failed` entry if the store call then fails. The event follows the entry; a failed send is a diagnostic only.
// The scope change (T077, AM-07) is the one exception: the store's bound action writes its entry inside its own step,
// so the BFF writes no `allowed` entry and keys the permission.change event on the LogEntryId the store returns.
import type {
  CallContext, ListQuery, RecordFields, ScopeChangePort, ScopeChangeResult, SearchHit, SearchOptions, StoredRecord,
} from "../../../../connectors/record-store/port";
import { entitySetOf, vendorColumnOf, type ChangeHistoryEntry } from "../../../../connectors/record-store/mapping";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import {
  accessOf, canSee, decideAction, decideScopeChange, kindClassOf, loggedReadOf, opinionFieldsOfCanonicalModel, refusal, ROLE_RIGHTS,
  type AccessSettings, type Action, type Decision, type KindClass, type Receipt, type RecordFacts, type ReturnedRow, type Scope,
  type ScopeChangeTarget, type Sensitivity, type UserAccess,
} from "../../../../packages/access-model";
import { TABLE_RULES } from "../../../../packages/canonical-model/table-rules";
import { TABLE_FIELDS, type AccessLogEntryRow, type TableName } from "../../../../packages/canonical-model/types";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import type { RecordsGateway, SignedInUser, UserRecordStore } from "../records/records-gateway";
import { IDS_PER_ENTRY, type AccessLogEntryInput } from "./access-log";
import type { AccessSettingsReader } from "./access-settings-reader";
import { BFF_DOOR, entryDetailOf, logRefusal, type RefusalLogDependencies } from "./refusal-log";
import type { EventRecord } from "./security-events";

/** Who is asking, all of it from the verified token (never from the request body or query, FR-032). */
export interface AccessCaller {
  /** The verified token's object id: the hub user id used for "own" and "own draft", and the entry's actingUser. */
  objectId: string;
  /** The token's `groups` claim; undefined when the token has none (refused, AM-01). */
  tokenGroups: readonly string[] | undefined;
  requestId: string;
  /** The user's own delegated token for the store, as F-005's gateway takes it. */
  signedInUser: SignedInUser;
}

export interface AccessControlledRecordsDependencies extends RefusalLogDependencies {
  gateway: RecordsGateway;
  settingsReader: AccessSettingsReader;
  /** Where a dropped row is reported (`access.mismatch`), with the request id only. */
  diagnostics: AccessDiagnostics;
  /** CON-08's bound scope-change action (port section 4). Absent, a scope change fails closed as unavailable. */
  scopeChanges?: ScopeChangePort;
}

export interface AccessControlledRecords {
  read(table: TableName, id: string, fields?: string[]): Promise<ConnectorResult<StoredRecord>>;
  list(table: TableName, query: ListQuery): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>>;
  /** Keyword search across the business record kinds. */
  search(keyword: string, options?: SearchOptions): Promise<ConnectorResult<{ hits: SearchHit[]; count: number; nextCursor?: string }>>;
  changesSince(table: TableName, changeToken?: string): Promise<ConnectorResult<{ changed: StoredRecord[]; nextChangeToken: string }>>;
  readChangeHistory(table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>>;
  exportRows(table: TableName, query: ListQuery): Promise<ConnectorResult<{ rows: StoredRecord[]; count: number }>>;
  create(table: TableName, fields: RecordFields): Promise<ConnectorResult<{ id: string; version: string }>>;
  update(table: TableName, id: string, version: string, changes: RecordFields): Promise<ConnectorResult<{ version: string }>>;
  archive(table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  /** The approval decision only; the approval workflow is F-022's. */
  approve(table: TableName, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  /** The role step for a kind no store table holds (job actions, run history): allowed only by the roles' rights. */
  decideWithoutRecord(action: Action, kindClass: KindClass): Promise<{ allowed: boolean }>;
  /**
   * Moves a record, its children and its links to another team scope or level (AM-07; FR-013, FR-014). Fails with
   * `bad_data` naming `scope` for a child or a link, and with `timeout` or `throttled` when the outcome is unknown.
   */
  changeScopeAndSensitivity(table: TableName, id: string, version: string, target: ScopeChangeTarget): Promise<ConnectorResult<ScopeChangeResult>>;
}

/** The fields a decision reads about a record; never a value it shows (port section 1). */
const FACT_FIELDS = ["scope", "sensitivity", "responsiblePerson", "status", "submittedBy"];

/** The log action of each access-model action (data-model section 1). */
const LOG_ACTION = { view: "read", create: "create", edit: "edit", approve: "approve", export: "export", delete: "archive" } as const;

/** The operations that only read. A role that may not view what they ask for gets the missing-record reply. */
const READ_OPERATIONS = new Set(["read", "list", "search", "changesSince", "readChangeHistory", "export"]);

/** The store's own table name (`srih_interaction`), which the access model's tables are keyed by. */
export function storeTableOf(table: TableName): string {
  const entitySet = entitySetOf(table);
  return entitySet.endsWith("ies") ? `${entitySet.slice(0, -3)}y` : entitySet.slice(0, -1);
}

/** Every field of a table the store can return: the whole record, when the caller names no fields. */
function readableFieldsOf(table: TableName): string[] {
  return (TABLE_FIELDS[table] ?? []).filter((field) => vendorColumnOf(table, field) !== undefined);
}

/** The fact fields one table holds: the store refuses a field a table does not have. */
function factFieldsOf(table: TableName): string[] {
  const readable = readableFieldsOf(table);
  return FACT_FIELDS.filter((field) => readable.includes(field));
}

/** The fields to ask the store for: the caller's (all of them when none are named), plus the facts the decision needs. */
function withFactFields(table: TableName, fields: readonly string[] | undefined): string[] {
  return [...new Set([...(fields ?? readableFieldsOf(table)), ...factFieldsOf(table)])];
}

function factsOf(table: TableName, record: RecordFields): RecordFacts {
  const storeTable = storeTableOf(table);
  const text = (value: unknown) => (typeof value === "string" ? value : undefined);
  return {
    table: storeTable,
    kindClass: kindClassOf(storeTable) ?? "technical",
    scope: text(record.scope) as Scope | undefined,
    sensitivity: text(record.sensitivity) as Sensitivity | undefined,
    responsiblePerson: text(record.responsiblePerson),
    submittedBy: text(record.submittedBy),
    status: text(record.status),
    hasParent: false,
    isLink: table === "link",
  };
}

/** The `table.` prefix of a hidden field (`positionVersion.stance`): the canonical table name in camel case. */
function hiddenFieldPrefixOf(table: TableName): string {
  return `${table.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())}.`;
}

/** The fields of this table hidden from the user (FR-010): none for a holder of the column profile. */
function hiddenFieldsOf(user: UserAccess, table: TableName): string[] {
  const prefix = hiddenFieldPrefixOf(table);
  return user.hiddenFields.filter((field) => field.startsWith(prefix)).map((field) => field.slice(prefix.length));
}

/** A copy of the row with every hidden field set to null; the value never leaves the BFF. */
function masked<Row extends RecordFields>(row: Row, hidden: readonly string[]): Row {
  const copy: RecordFields = { ...row };
  for (const field of hidden) if (Object.hasOwn(copy, field)) copy[field] = null;
  return copy as Row;
}

/** The opinion fields of one table (FR-010), as field names without the table prefix. */
function opinionFieldsOf(table: TableName): string[] {
  const prefix = hiddenFieldPrefixOf(table);
  return opinionFieldsOfCanonicalModel().filter((field) => field.startsWith(prefix)).map((field) => field.slice(prefix.length));
}

/** The opinion fields a returned row shows the user: not hidden from them, and holding a value. Names only. */
function openedOpinionFieldsOf(user: UserAccess, table: TableName, row: RecordFields): string[] {
  const hidden = hiddenFieldsOf(user, table);
  return opinionFieldsOf(table).filter((field) => !hidden.includes(field) && row[field] !== null && row[field] !== undefined);
}

/** The administrator role a caller holds, named on their entries (FR-015, T-LOG-03). */
function adminRoleOf(user: UserAccess | undefined): "hub_administrator" | "support_admin" | undefined {
  if (user?.roles.includes("hub_administrator")) return "hub_administrator";
  if (user?.roles.includes("support_admin")) return "support_admin";
  return undefined;
}

/** Whether a whole reply is general: no sensitive or restricted record in it. Only such a read may be held (AM-14). */
function isGeneralReply(rows: readonly ReturnedRow[]): boolean {
  return rows.every((row) => row.facts.sensitivity !== "sensitive" && row.facts.sensitivity !== "restricted");
}

/** Whether any role the user holds grants the action on the class at all (the role step before the store call). */
function mayEverDo(user: UserAccess, action: Action, kindClass: KindClass): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role][action].some((grant) => grant.kindClass === kindClass));
}

/**
 * The reply category of a refusal. A record the user may not see gets the missing-record reply, the same for all
 * three causes (AM-04). A role that holds no right to view a record kind gets it too when it asks to read one, so
 * nothing shows that such a record exists (spec Story 1 scenarios 8 and 10). A user with no role, and every refused
 * change, is told "not allowed".
 */
function categoryOf(operation: string, decision: Decision): SharedErrorCategory {
  if (decision.allowed || decision.reason === "no_role") return "not_allowed";
  const notVisible = decision.reason === "out_of_scope" || decision.reason === "below_clearance" || decision.reason === "not_found";
  return notVisible || READ_OPERATIONS.has(operation) ? "not_found" : "not_allowed";
}

function failure(operation: string, category: SharedErrorCategory, fieldName?: string): ConnectorFailureResult {
  return { status: "failure", operation, error: { category, retryable: false, fieldName }, durationMilliseconds: 0, retryCount: 0 };
}

const SCOPE_CHANGE = "changeScopeAndSensitivity";
/**
 * Failures after which the store may or may not have applied the change: the action is never repeated, and the BFF
 * writes no entry of its own, because the store may already hold the change's entry.
 */
const UNKNOWN_OUTCOMES: readonly SharedErrorCategory[] = ["timeout", "throttled"];

/** The facts AM-07 reads: those of any decision, and whether the record takes its scope from a parent. */
function scopeChangeFactsOf(table: TableName, record: RecordFields): RecordFacts {
  return { ...factsOf(table, record), hasParent: TABLE_RULES[table].kind === "child-of" };
}

export function createAccessControlledRecords(dependencies: AccessControlledRecordsDependencies) {
  return {
    forCaller(caller: AccessCaller): AccessControlledRecords {
      const store: UserRecordStore = dependencies.gateway.forUser(caller.signedInUser, caller.requestId);

      // What this request's settings read gave: the settings (for loggedReadOf) and the user's access (for adminRole).
      let requestSettings: AccessSettings | undefined;
      let requestUser: UserAccess | undefined;

      /** The user's access for this request: the settings are read every time, never cached (IA-12). */
      async function userAccess(): Promise<UserAccess> {
        const read = await dependencies.settingsReader.read(store);
        // Settings the store could not give are unusable: no access at all (AM-10, fail closed).
        const checked = read.kind === "store-unavailable" ? { kind: "unusable" as const, problems: [] } : read;
        requestSettings = checked.kind === "complete" ? checked.settings : undefined;
        requestUser = accessOf(caller.tokenGroups, checked, caller.objectId);
        return requestUser;
      }

      /** Sends the events of one written entry; a failed send never changes the reply (port section 3, step 6). */
      async function sendEventsOf(facts: Parameters<typeof dependencies.sendEvents>[0]): Promise<void> {
        try {
          await dependencies.sendEvents(facts);
        } catch {
          dependencies.diagnostics.record("event_send_failed", caller.requestId);
        }
      }

      /**
       * Steps 4 and 5 of a read: works out whether the returned rows are logged (always, for an export), writes the
       * entry before the reply and sends its events. Gives back a failure when the entry could not be written, unless
       * the read is general and its entry could be held (AM-14).
       */
      async function logReturnedRows(
        operation: string, action: "read" | "export", user: UserAccess, table: TableName, rows: readonly StoredRecord[],
        refusedRest?: Receipt,
      ): Promise<ConnectorFailureResult | undefined> {
        const returned: ReturnedRow[] = rows.map((row) => ({ id: row.id, facts: factsOf(table, row), openedOpinionFields: openedOpinionFieldsOf(user, table, row) }));
        // Settings were complete, or the user would hold no role and never reach here.
        const logged = requestSettings === undefined ? undefined : loggedReadOf(user, returned, requestSettings);
        if (action === "read" && !logged?.logged) return undefined;
        const loggedIds: readonly string[] = logged?.recordIds ?? [];
        const loggedRows = action === "export" ? returned : returned.filter((row) => loggedIds.includes(row.id));

        const entry: AccessLogEntryInput = {
          caller: { objectId: caller.objectId }, requestId: caller.requestId, action, outcome: "allowed",
          receipt: logged?.logged ? logged.receipt : "action", recordTable: storeTableOf(table),
          recordIds: loggedRows.map((row) => row.id), recordCount: loggedRows.length, fieldNames: logged?.fieldNames ?? [],
          // A partial export also names why the rest was not returned (pr feedback 1 item 9; data-model section 8).
          detail: entryDetailOf(caller.requestId, adminRoleOf(user)) + (refusedRest === undefined ? "" : `;refusal=${refusedRest}`),
        };
        const written = await dependencies.accessLog.write(entry);
        if (!written.written) {
          dependencies.diagnostics.record("log_unavailable", caller.requestId);
          if (action === "read" && isGeneralReply(returned) && dependencies.accessLog.hold(entry).held) return undefined;
          return failure(operation, "log_unavailable");
        }
        for (const part of written.parts) {
          const inPart = loggedRows.slice((part.partNumber - 1) * IDS_PER_ENTRY, part.partNumber * IDS_PER_ENTRY);
          const records: EventRecord[] = inPart.map((row) => ({ table: row.facts.table, id: row.id, scope: row.facts.scope, sensitivity: row.facts.sensitivity }));
          await sendEventsOf({
            logEntryId: part.logEntryId, partNumber: part.partNumber, actingUser: caller.objectId, action, outcome: "allowed",
            receipt: entry.receipt, recordCount: loggedRows.length, door: BFF_DOOR, requestId: caller.requestId,
            target: { kind: "records", records }, adminRole: adminRoleOf(user),
          });
        }
        return undefined;
      }

      /**
       * A change with its entries: the `allowed` entry before the store call (if it cannot be written, nothing is
       * sent to the store, FR-017), and a `failed` entry if the store call then fails.
       */
      async function withChangeLogged<T>(
        operation: string, action: Action, storeTable: string, id: string | undefined, call: () => Promise<ConnectorResult<T>>,
        newIdOf?: (created: T) => string,
      ): Promise<ConnectorResult<T>> {
        const entry: AccessLogEntryInput = {
          caller: { objectId: caller.objectId }, requestId: caller.requestId, action: LOG_ACTION[action], outcome: "allowed",
          receipt: "action", recordTable: storeTable, recordIds: id === undefined ? [] : [id], recordCount: id === undefined ? 0 : 1,
          detail: entryDetailOf(caller.requestId, adminRoleOf(requestUser)),
        };
        if (!(await dependencies.accessLog.write(entry)).written) {
          dependencies.diagnostics.record("log_unavailable", caller.requestId);
          return failure(operation, "log_unavailable");
        }
        const result = await call();
        // A failed change adds a `failed` entry; a failed create names no record, as none exists (pr feedback 1 item 9).
        if (result.status === "failure") await dependencies.accessLog.write({ ...entry, outcome: "failed" });
        else if (newIdOf !== undefined) {
          // A create's first entry was written before the record existed, so it names none. Once the store gives the
          // new id, a second entry names it (pr feedback 1 item 9). The record already exists, so if this entry cannot
          // be written now it is held and written later with lateWrite=true (AM-14), never dropped.
          const named: AccessLogEntryInput = { ...entry, recordIds: [newIdOf(result.value)], recordCount: 1 };
          if (!(await dependencies.accessLog.write(named)).written) {
            dependencies.diagnostics.record("log_unavailable", caller.requestId);
            dependencies.accessLog.hold(named);
          }
        }
        return result;
      }

      /** Writes the refusal with the service identity, sends access.denied, and gives the reply for it. */
      async function refuse(operation: string, action: Action, table: string | undefined, decision: Decision, id?: string): Promise<ConnectorFailureResult> {
        return refuseLogged(operation, LOG_ACTION[action], table, decision, id);
      }

      /** As refuse, for a log action that is not one of the access-model actions (the scope change). */
      async function refuseLogged(
        operation: string, logAction: NonNullable<AccessLogEntryRow["action"]>, table: string | undefined, decision: Decision, id?: string,
      ): Promise<ConnectorFailureResult> {
        if (decision.allowed) throw new Error("refuse called with an allowed decision");
        // The refusal's events go through sendEventsOf too, so a sender that fails never changes the reply (T-EVT-02).
        const logged = await logRefusal({ accessLog: dependencies.accessLog, sendEvents: sendEventsOf }, {
          objectId: caller.objectId, requestId: caller.requestId, action: logAction, receipt: decision.receipt, recordTable: table, recordId: id,
          adminRole: adminRoleOf(requestUser),
        });
        // A refusal that cannot be logged is still a refusal, but the caller is told the log is down (FR-017).
        return failure(operation, logged ? categoryOf(operation, decision) : "log_unavailable");
      }

      /** The role step: no role (AM-01), then whether any role grants the action on the table's class (AM-02). */
      function roleStep(user: UserAccess, action: Action, kindClass: KindClass | undefined): Decision | undefined {
        if (user.roles.length === 0) return refusal("no_role");
        if (kindClass === undefined || !mayEverDo(user, action, kindClass)) return refusal("action_not_allowed");
        return undefined;
      }

      /** The rows of one reply the hub's own rule lets the user see, masked. Each dropped row is an `access.mismatch`. */
      function secondCheck<Row extends RecordFields>(user: UserAccess, table: TableName, rows: readonly Row[]): Row[] {
        const hidden = hiddenFieldsOf(user, table);
        const kept: Row[] = [];
        for (const row of rows) {
          const facts = factsOf(table, row);
          if (canSee(user, facts.scope, facts.sensitivity)) kept.push(masked(row, hidden));
          else dependencies.diagnostics.record("access.mismatch", caller.requestId);
        }
        return kept;
      }

      /** A filter on a hidden field would tell its value by what it finds, so it is refused, naming the field (FR-010). */
      function hiddenFilterOf(user: UserAccess, table: TableName, query: ListQuery): string | undefined {
        const hidden = hiddenFieldsOf(user, table);
        return Object.keys(query.where ?? {}).find((field) => hidden.includes(field));
      }

      /** Reads the facts of one record as the user, for a decision about changing it. */
      async function factsFor(table: TableName, id: string): Promise<RecordFacts | undefined> {
        const read = await store.readRecord(table, id, factFieldsOf(table));
        return read.status === "success" ? factsOf(table, read.value) : undefined;
      }

      /** The decision for a change to an existing record: the role step, then the record's own facts. */
      async function decideChange(operation: string, action: Action, table: TableName, id: string): Promise<ConnectorFailureResult | undefined> {
        const user = await userAccess();
        const storeTable = storeTableOf(table);
        const early = roleStep(user, action, kindClassOf(storeTable));
        if (early) return refuse(operation, action, storeTable, early, id);
        const facts = await factsFor(table, id);
        const decision = facts ? decideAction(user, action, facts) : refusal("not_found");
        return decision.allowed ? undefined : refuse(operation, action, storeTable, decision, id);
      }

      /** The role step and the hidden-field filter check of a read of many rows. */
      async function beforeManyRows(operation: string, action: Action, table: TableName, query: ListQuery): Promise<UserAccess | ConnectorFailureResult> {
        const user = await userAccess();
        const storeTable = storeTableOf(table);
        const early = roleStep(user, action, kindClassOf(storeTable));
        if (early) return refuse(operation, action, storeTable, early);
        const hiddenField = hiddenFilterOf(user, table, query);
        return hiddenField === undefined ? user : failure(operation, "bad_data", hiddenField);
      }

      /** Opens one record by id: the role step, the store read as the user, then the hub's own rule and masking. */
      async function readOne(table: TableName, id: string, fields?: string[]): Promise<ConnectorResult<StoredRecord>> {
        const user = await userAccess();
        const storeTable = storeTableOf(table);
        const early = roleStep(user, "view", kindClassOf(storeTable));
        if (early) return refuse("read", "view", storeTable, early, id);
        const result = await store.readRecord(table, id, withFactFields(table, fields));
        // The store answers a record the user may not see as missing (RS-09). Both are refusals with receipt `scope`,
        // logged alike, so the entry never shows whether the record exists (AM-04, R-13, T-RCP-02).
        if (result.status === "failure" && result.error.category === "not_found") return refuse("read", "view", storeTable, refusal("not_found"), id);
        if (result.status === "failure") return result;
        const decision = decideAction(user, "view", factsOf(table, result.value));
        if (!decision.allowed) {
          // The store gave the user a row the hub's rule refuses: report it, then reply as for a missing record.
          dependencies.diagnostics.record("access.mismatch", caller.requestId);
          return refuse("read", "view", storeTable, decision, id);
        }
        const value = masked(result.value, hiddenFieldsOf(user, table));
        return (await logReturnedRows("read", "read", user, table, [value])) ?? { ...result, value };
      }

      /** AM-07 before the store is asked: no role, then the record's facts read as the user. Undefined when allowed. */
      async function decideScopeChangeOf(table: TableName, id: string, target: ScopeChangeTarget): Promise<ConnectorFailureResult | undefined> {
        const user = await userAccess();
        const storeTable = storeTableOf(table);
        if (user.roles.length === 0) return refuseLogged(SCOPE_CHANGE, "scope-change", storeTable, refusal("no_role"), id);
        const read = await store.readRecord(table, id, factFieldsOf(table));
        // A store that could not answer is not a refusal: nothing is decided and nothing is changed.
        if (read.status === "failure" && read.error.category !== "not_found") return read;
        const decision = read.status === "success" ? decideScopeChange(user, scopeChangeFactsOf(table, read.value), target) : refusal("not_found");
        if (decision.allowed) return undefined;
        // A child or a link is bad data, not a refusal: its scope is never its own to change (Story 3 scenario 7).
        if (decision.reason === "bad_data") return failure(SCOPE_CHANGE, "bad_data", decision.field);
        return refuseLogged(SCOPE_CHANGE, "scope-change", storeTable, decision, id);
      }

      /**
       * The bound action as the signed-in user; its entry is written inside the store's step. Then one permission.change,
       * keyed on the LogEntryId the store returned (tasks feedback 4 item 2), never on anything the caller sent.
       */
      async function changeInStore(table: TableName, id: string, version: string, target: ScopeChangeTarget): Promise<ConnectorResult<ScopeChangeResult>> {
        if (!dependencies.scopeChanges) return failure(SCOPE_CHANGE, "unavailable");
        const storeTable = storeTableOf(table);
        const detail = entryDetailOf(caller.requestId, adminRoleOf(requestUser));
        const changed = await dependencies.scopeChanges.changeScopeAndSensitivity(userCallContext(), table, id, version, target, { requestId: caller.requestId, detail });
        if (changed.status === "failure") {
          await logScopeChangeFailure(changed.error.category, storeTable, id, detail);
          return changed;
        }
        await sendEventsOf({
          logEntryId: changed.value.logEntryId, partNumber: 1, actingUser: caller.objectId, action: "scope-change", outcome: "allowed",
          receipt: "action", recordCount: 1, door: BFF_DOOR, requestId: caller.requestId, adminRole: adminRoleOf(requestUser),
          target: { kind: "records", records: [{ table: storeTable, id, scope: target.scope, sensitivity: target.sensitivity }] },
        });
        return changed;
      }

      /**
       * A scope change the store did not make gets a `failed` entry, so the log never lacks a change that was tried
       * (SC-006). None is written when the log itself is down, or when the outcome is unknown: the store may already
       * hold the change's own entry.
       */
      async function logScopeChangeFailure(category: SharedErrorCategory, storeTable: string, id: string, detail: string): Promise<void> {
        if (category === "log_unavailable" || UNKNOWN_OUTCOMES.includes(category)) return;
        await dependencies.accessLog.write({
          caller: { objectId: caller.objectId }, requestId: caller.requestId, action: "scope-change", outcome: "failed", receipt: "action",
          recordTable: storeTable, recordIds: [id], recordCount: 1, detail,
        });
      }

      /** The caller's own delegated token for the bound action, as F-005's gateway builds it for every other call. */
      function userCallContext(): CallContext {
        return {
          identity: { kind: "signed-in", reference: caller.signedInUser.reference },
          userToken: caller.signedInUser.token,
          requestContext: { requestIdentifier: caller.requestId },
        };
      }

      return {
        read: readOne,

        async list(table, query) {
          const checked = await beforeManyRows("list", "view", table, query);
          if ("status" in checked) return checked;
          const listed = await store.listRecords(table, { ...query, fields: withFactFields(table, query.fields) });
          if (listed.status === "failure") return listed;
          const records = secondCheck(checked, table, listed.value.records);
          return (await logReturnedRows("list", "read", checked, table, records)) ?? { ...listed, value: { ...listed.value, records } };
        },

        async search(keyword, options) {
          // Search reaches the business record kinds only, so the role step is the view right on the business class.
          const user = await userAccess();
          const early = roleStep(user, "view", "business");
          if (early) return refuse("search", "view", undefined, early);
          const found = await store.searchRecords(keyword, options);
          if (found.status === "failure") return found;
          // A hit names a record but not its scope, so each is checked against the record's own facts.
          const hits: SearchHit[] = [];
          const keptByTable = new Map<TableName, StoredRecord[]>();
          for (const hit of found.value.hits) {
            const read = await store.readRecord(hit.table, hit.id, factFieldsOf(hit.table));
            const facts = read.status === "success" ? factsOf(hit.table, read.value) : undefined;
            if (read.status === "success" && facts && canSee(user, facts.scope, facts.sensitivity)) {
              hits.push(hit);
              keptByTable.set(hit.table, [...(keptByTable.get(hit.table) ?? []), read.value]);
            } else {
              dependencies.diagnostics.record("access.mismatch", caller.requestId);
            }
          }
          // A kept hit is a read: it goes through loggedReadOf and its entry is written before the reply (T118,
          // FR-016, FR-017). The rows carry only their facts, so a hit never counts as opening an opinion field.
          for (const [table, rows] of keptByTable) {
            const notLogged = await logReturnedRows("search", "read", user, table, rows);
            if (notLogged) return notLogged;
          }
          const dropped = found.value.hits.length - hits.length;
          return { ...found, value: { ...found.value, hits, count: found.value.count - dropped } };
        },

        async changesSince(table, changeToken) {
          const checked = await beforeManyRows("changesSince", "view", table, {});
          if ("status" in checked) return checked;
          const changes = await store.listChangesSince(table, changeToken);
          if (changes.status === "failure") return changes;
          // F-005's change feed names each changed record by id only, so each is read as the user to get its fields
          // and its scope and level for the second check. A removed record (no version) and one the store no longer
          // gives this user cannot be judged, so they are left out (fail closed).
          const read: StoredRecord[] = [];
          for (const entry of changes.value.changed) {
            if (entry.version === "") continue;
            const one = await store.readRecord(table, entry.id, withFactFields(table, undefined));
            if (one.status === "success") read.push(one.value);
          }
          const changed = secondCheck(checked, table, read);
          return (await logReturnedRows("changesSince", "read", checked, table, changed)) ?? { ...changes, value: { ...changes.value, changed } };
        },

        async readChangeHistory(table, id) {
          // The history of a record is shown only to a user who may see the record itself.
          const opened = await readOne(table, id);
          if (opened.status === "failure") return opened;
          return store.readChangeHistory(table, id);
        },

        async exportRows(table, query) {
          const checked = await beforeManyRows("export", "export", table, query);
          if ("status" in checked) return checked;
          const listed = await store.listRecords(table, { ...query, fields: withFactFields(table, query.fields) });
          if (listed.status === "failure") return listed;
          const visible = secondCheck(checked, table, listed.value.records);
          // Export is decided row by row: an engager exports only their own records (FS 2.2).
          const decisions = visible.map((record) => ({ record, decision: decideAction(checked, "export", factsOf(table, record)) }));
          const rows = decisions.filter((entry) => entry.decision.allowed).map((entry) => entry.record);
          const firstRefusal = decisions.find((entry) => !entry.decision.allowed);
          if (rows.length === 0 && firstRefusal) return refuse("export", "export", storeTableOf(table), firstRefusal.decision);
          // Every export is logged, whatever it holds (FR-015). The count is of the rows the user gets (FR-029). When
          // some rows were refused, the entry names the refusal's receipt; if it cannot be written, nothing is returned.
          const refusedRest = firstRefusal && !firstRefusal.decision.allowed ? firstRefusal.decision.receipt : undefined;
          return (await logReturnedRows("export", "export", checked, table, rows, refusedRest)) ?? { ...listed, operation: "export", value: { rows, count: rows.length } };
        },

        async create(table, fields) {
          const user = await userAccess();
          const storeTable = storeTableOf(table);
          const early = roleStep(user, "create", kindClassOf(storeTable));
          if (early) return refuse("create", "create", storeTable, early);
          // A new record is judged by the values it would be saved with: its scope, level and responsible person.
          const decision = decideAction(user, "create", factsOf(table, fields));
          if (!decision.allowed) return refuse("create", "create", storeTable, decision);
          return withChangeLogged("create", "create", storeTable, undefined, () => store.createRecord(table, fields), (created) => created.id);
        },

        async update(table, id, version, changes) {
          const refused = await decideChange("update", "edit", table, id);
          return refused ?? withChangeLogged("update", "edit", storeTableOf(table), id, () => store.updateRecord(table, id, version, changes));
        },

        async archive(table, id, version) {
          const refused = await decideChange("archive", "delete", table, id);
          return refused ?? withChangeLogged("archive", "delete", storeTableOf(table), id, () => store.archiveRecord(table, id, version));
        },

        async approve(table, id, version) {
          const refused = await decideChange("approve", "approve", table, id);
          // The decision only: the approval workflow is F-022's, so the store is not called here.
          return refused ?? withChangeLogged("approve", "approve", storeTableOf(table), id, async () => (
            { status: "success" as const, operation: "approve", value: { version }, durationMilliseconds: 0, retryCount: 0 }
          ));
        },

        async decideWithoutRecord(action, kindClass) {
          const user = await userAccess();
          const decision = roleStep(user, action, kindClass) ?? { allowed: true as const, receipt: "action" as const };
          if (!decision.allowed) await refuse("decide", action, kindClass, decision);
          return { allowed: decision.allowed };
        },

        async changeScopeAndSensitivity(table, id, version, target) {
          const refused = await decideScopeChangeOf(table, id, target);
          return refused ?? changeInStore(table, id, version, target);
        },
      };
    },
  };
}
