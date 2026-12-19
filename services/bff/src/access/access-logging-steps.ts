// The logging steps of AccessControlledRecords (T088; FR-015 to FR-017, AM-04, AM-14; contracts/access-model-port.md
// section 3, steps 4 to 6). A read is logged after masking when loggedReadOf says so (a restricted record, a ring-fenced
// scope or an opened opinion field), and the entry is written before the reply; if it cannot be written the reply is
// log_unavailable, except for a general read, whose entry is held (AM-14). An export is always logged. A change writes
// its entry before the store call (nothing is sent if that fails) and a `failed` entry if the store call then fails.
// A refusal writes a `refused` entry with the backend service identity and sends `access.denied`. The event follows
// the entry; a failed send is a diagnostic only.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import {
  kindClassOf, loggedReadOf, type Action, type Decision, type Receipt, type ReturnedRow, type UserAccess,
} from "../../../../packages/access-model";
import type { AccessLogEntryRow, TableName } from "../../../../packages/canonical-model/types";
import { IDS_PER_ENTRY, SEVERAL_TABLES, type AccessLogEntryInput } from "./access-log";
import { adminRoleOf, failure, sendEventsOf, type AccessRequest, type GatheredRow } from "./access-request";
import { factsOf, openedOpinionFieldsOf, storeTableOf } from "./record-facts";
import { BFF_DOOR, entryDetailOf, logRefusal } from "./refusal-log";
import type { EventRecord } from "./security-events";

/** The log action of each access-model action (data-model section 1). */
export const LOG_ACTION = { view: "read", create: "create", edit: "edit", approve: "approve", export: "export", delete: "archive" } as const;

/** The operations that only read. A role that may not view what they ask for gets the missing-record reply. */
const READ_OPERATIONS = new Set(["read", "list", "search", "changesSince", "readChangeHistory", "export"]);

/** Whether a whole reply is general: no sensitive or restricted record in it. Only such a read may be held (AM-14). */
function isGeneralReply(rows: readonly ReturnedRow[]): boolean {
  return rows.every((row) => row.facts.sensitivity !== "sensitive" && row.facts.sensitivity !== "restricted");
}

/**
 * The reply category of a refusal. A record the user may not see gets the missing-record reply, the same for all
 * three causes (AM-04). A role that holds no right to view a record kind gets it too when it asks to read one, so
 * nothing shows that such a record exists (spec Story 1 scenarios 8 and 10). A user with no role, and every refused
 * change, is told "not allowed".
 */
function categoryOf(operation: string, decision: Decision): SharedErrorCategory {
  if (decision.allowed || decision.reason === "no_role") return "not_allowed";
  // F-022: a record outside the audience is as missing as one out of scope; a change blocked by an open version is a business
  // refusal (category `refused`, reason `change_in_progress`; see refuseLogged), not a missing right.
  const notVisible = decision.reason === "out_of_scope" || decision.reason === "below_clearance" || decision.reason === "not_found"
    || decision.reason === "draft_audience";
  return decision.reason === "change_in_progress" ? "refused" : notVisible || READ_OPERATIONS.has(operation) ? "not_found" : "not_allowed";
}

/** The rows one read or export returns, after masking, and what the entry needs to know about them. */
export interface ReturnedRows {
  operation: string;
  action: "read" | "export";
  user: UserAccess;
  table: TableName;
  rows: readonly StoredRecord[];
  /** The receipt of the first refused row, when a partial export left some rows out. */
  refusedRest?: Receipt;
  /**
   * F-027 CR-F027-03: write the entry for this read even when it returns no row, or only rows the rule would not log.
   * A report request is always on the record. Unset or false, the read behaves as before. The entry still names only
   * the rows the rule logs, so a general row's id is not written.
   */
  alwaysLogged?: boolean;
  /**
   * F-027: the rows of other tables returned by the same request (a report counts several kinds of record), so one
   * request still writes one entry.
   */
  moreRows?: ReadonlyArray<{ table: TableName; rows: readonly StoredRecord[] }>;
  /** F-027 CR-F027-03: the door this entry names in place of the backend-for-frontend's, and its further detail keys. */
  reportDetail?: { door: string; keys: ReadonlyArray<readonly [string, string]> };
  /** F-027: the rows were read but nothing was given (a file too large to send). The entry says so; no event is sent. */
  outcome?: "failed";
  /**
   * F-042 CR-F042-03: when the entry cannot be written, never hold it for later (AM-14) and fail the request instead. A
   * load or push reads many records on behalf of a person, so even a ring-fenced General read must be on the record
   * before anything is sent. Unset, the read behaves as before.
   */
  neverHold?: boolean;
  /**
   * F-042 CR-F042-03: the row count of the whole load or push, which may span several tables. The entry's `recordCount`
   * and the `record.export` event's `rows` carry this total, so F-008's `mass_export` rule alerts on the total and not
   * on one table's share. Unset, the count is that of the rows this call names, as before.
   */
  totalRows?: number;
}

/**
 * Steps 4 and 5 of a read: works out whether the returned rows are logged (always, for an export), writes the
 * entry before the reply and sends its events. Gives back a failure when the entry could not be written, unless
 * the read is general and its entry could be held (AM-14).
 */
export async function logReturnedRows(request: AccessRequest, returnedRows: ReturnedRows): Promise<ConnectorFailureResult | undefined> {
  const { operation, action, user, table, rows, refusedRest, alwaysLogged, moreRows, reportDetail, outcome, neverHold, totalRows } = returnedRows;
  const named = [{ table, rows }, ...(moreRows ?? [])].flatMap((group): GatheredRow[] => group.rows.map((row) => ({
    id: row.id, facts: factsOf(group.table, row), openedOpinionFields: openedOpinionFieldsOf(user, group.table, row),
    storeTable: storeTableOf(group.table),
  })));
  // A request that writes one entry for all its reads (F-016 FR-011) only keeps the rows here. An always-logged read
  // writes its own entry: the gathered entry would be missing when the request returned no row.
  if (action === "read" && request.gathered !== undefined && alwaysLogged !== true) {
    request.gathered.push(...named);
    return undefined;
  }
  // An export of no rows still names the table it was of.
  return writeEntry(request, {
    operation, action, user, refusedRest, returned: named, tableWhenNoRows: storeTableOf(table), alwaysLogged,
    severalTables: moreRows !== undefined, reportDetail, outcome, neverHold, totalRows,
  });
}

/**
 * Runs the reads of one request and then writes their one entry (F-016 FR-011). `read` gives the reply; the reply is
 * only given when the entry for the rows it holds is written, or held as AM-14 allows.
 */
export async function loggedAsOneRead<Reply>(
  request: AccessRequest, operation: string, read: () => Promise<Reply>, isSent: (reply: Reply) => boolean,
): Promise<Reply | ConnectorFailureResult> {
  const gathered: GatheredRow[] = [];
  request.gathered = gathered;
  try {
    const reply = await read();
    // A reply that returns no record (a refusal, a failure) has nothing to log.
    if (!isSent(reply) || gathered.length === 0 || request.user === undefined) return reply;
    return (await writeEntry(request, { operation, action: "read", user: request.user, returned: onceEachRecord(gathered) })) ?? reply;
  } finally {
    request.gathered = undefined;
  }
}

/** What a derived read tells the log about itself: the opinion field names it used and how many it returned. */
export interface OpinionReadSummary {
  fieldNames: readonly string[];
  count: number;
}

/**
 * Runs a read door whose reply is derived from opinion fields (F-025 FR-008) and writes exactly one entry for the request:
 * the caller, the time, the summary's field names and count, and the ids of any restricted record it read. No value is in it.
 * The per-page entries the store reads would write are not written. When the entry cannot be written nothing is sent
 * (fail closed): the reply is `log_unavailable` even for a general read, as FR-008 says.
 * A reply with no summary, or a count of 0, writes no entry. With `keepGenericEntry` such a reply still gets the one
 * entry the rows it read call for (F-016 FR-011), so a door that also lists restricted records keeps its older logging.
 */
export async function loggedAsOpinionRead<Reply>(
  request: AccessRequest, operation: string, read: () => Promise<Reply>, isSent: (reply: Reply) => boolean,
  summaryOf: (reply: Reply) => OpinionReadSummary | undefined, keepGenericEntry = false,
): Promise<Reply | ConnectorFailureResult> {
  const gathered: GatheredRow[] = [];
  request.gathered = gathered;
  try {
    const reply = await read();
    if (!isSent(reply) || request.user === undefined) return reply;
    const summary = summaryOf(reply);
    if (summary !== undefined && summary.count > 0) return (await writeSummaryEntry(request, operation, request.user, summary, gathered)) ?? reply;
    if (keepGenericEntry && gathered.length > 0) return (await writeEntry(request, { operation, action: "read", user: request.user, returned: onceEachRecord(gathered) })) ?? reply;
    return reply;
  } finally {
    request.gathered = undefined;
  }
}

async function writeSummaryEntry(
  request: AccessRequest, operation: string, user: UserAccess, summary: OpinionReadSummary, gathered: readonly GatheredRow[],
): Promise<ConnectorFailureResult | undefined> {
  const { caller, dependencies } = request;
  // One entry only: the restricted records are named (a read of one logs user, time and record), up to what one entry holds.
  const restricted = onceEachRecord(gathered).filter((row) => row.facts.sensitivity === "restricted").slice(0, IDS_PER_ENTRY);
  const entry: AccessLogEntryInput = {
    caller: { objectId: caller.objectId }, requestId: caller.requestId, action: "read", outcome: "allowed", receipt: "field",
    recordTable: restricted.length > 0 ? tableOfEntry(restricted) : SEVERAL_TABLES, recordIds: restricted.map((row) => row.id),
    recordCount: summary.count, fieldNames: summary.fieldNames, detail: entryDetailOf(caller.requestId, adminRoleOf(user)),
  };
  const written = await dependencies.accessLog.write(entry);
  if (!written.written) {
    dependencies.diagnostics.record("log_unavailable", caller.requestId);
    return failure(operation, "log_unavailable");
  }
  for (const part of written.parts) {
    const records: EventRecord[] = restricted.map((row) => ({ table: row.facts.table, id: row.id, scope: row.facts.scope, sensitivity: row.facts.sensitivity }));
    await sendEventsOf(request, {
      logEntryId: part.logEntryId, partNumber: part.partNumber, actingUser: caller.objectId, action: "read", outcome: "allowed",
      receipt: "field", recordCount: summary.count, door: BFF_DOOR, requestId: caller.requestId,
      target: { kind: "records", records }, adminRole: adminRoleOf(user),
    });
  }
  return undefined;
}

/** Each record once, with every opinion field any of its reads opened. */
function onceEachRecord(rows: readonly GatheredRow[]): GatheredRow[] {
  const byRecord = new Map<string, GatheredRow>();
  for (const row of rows) {
    const key = `${row.storeTable} ${row.id}`;
    const seen = byRecord.get(key);
    byRecord.set(key, seen === undefined ? row : { ...seen, openedOpinionFields: [...new Set([...seen.openedOpinionFields, ...row.openedOpinionFields])] });
  }
  return [...byRecord.values()];
}

interface EntryToWrite {
  operation: string;
  action: "read" | "export";
  user: UserAccess;
  returned: readonly GatheredRow[];
  refusedRest?: Receipt;
  tableWhenNoRows?: string;
  alwaysLogged?: boolean;
  /** The rows may be of several tables, so the entry's table is worked out from the rows it names. */
  severalTables?: boolean;
  reportDetail?: ReturnedRows["reportDetail"];
  outcome?: ReturnedRows["outcome"];
  neverHold?: ReturnedRows["neverHold"];
  totalRows?: ReturnedRows["totalRows"];
}

/** The entry's detail: the usual keys, or a report's door and keys. A refused rest is named after them. */
function detailOf(request: AccessRequest, toWrite: EntryToWrite): string {
  const { user, refusedRest, reportDetail } = toWrite;
  const usual = entryDetailOf(request.caller.requestId, adminRoleOf(user), reportDetail?.door);
  const keys = (reportDetail?.keys ?? []).map(([key, value]) => `;${key}=${value}`).join("");
  // A partial export also names why the rest was not returned (pr feedback 1 item 9; data-model section 8).
  return usual + keys + (refusedRest === undefined ? "" : `;refusal=${refusedRest}`);
}

/** The table an entry names: the one its records are from, or the mark that they are from more than one. */
function tableOfEntry(rows: readonly GatheredRow[]): string {
  const [first, ...rest] = new Set(rows.map((row) => row.storeTable));
  return rest.length === 0 ? first : SEVERAL_TABLES;
}

async function writeEntry(request: AccessRequest, toWrite: EntryToWrite): Promise<ConnectorFailureResult | undefined> {
  const { operation, action, user, returned, tableWhenNoRows, alwaysLogged, severalTables } = toWrite;
  const { caller, dependencies } = request;
  // Settings were complete, or the user would hold no role and never reach here.
  const logged = request.settings === undefined ? undefined : loggedReadOf(user, returned, request.settings);
  if (action === "read" && !logged?.logged && alwaysLogged !== true) return undefined;
  const loggedIds: readonly string[] = logged?.recordIds ?? [];
  const loggedRows = action === "export" ? returned : returned.filter((row) => loggedIds.includes(row.id));

  const entry: AccessLogEntryInput = {
    caller: { objectId: caller.objectId }, requestId: caller.requestId, action, outcome: toWrite.outcome ?? "allowed",
    receipt: logged?.logged ? logged.receipt : "action",
    recordTable: severalTables && loggedRows.length > 0 ? tableOfEntry(loggedRows) : tableWhenNoRows ?? tableOfEntry(loggedRows),
    recordIds: loggedRows.map((row) => row.id), recordCount: toWrite.totalRows ?? loggedRows.length, fieldNames: logged?.fieldNames ?? [],
    detail: detailOf(request, toWrite),
  };
  const written = await dependencies.accessLog.write(entry);
  if (!written.written) {
    dependencies.diagnostics.record("log_unavailable", caller.requestId);
    // A read that must always be on the record is not given before its entry is written (F-027 FR-014).
    if (action === "read" && alwaysLogged !== true && toWrite.neverHold !== true && isGeneralReply(returned) && dependencies.accessLog.hold(entry).held) return undefined;
    return failure(operation, "log_unavailable");
  }
  // Nothing was given, so there is no read or export for an event to tell of.
  if (toWrite.outcome === "failed") return undefined;
  for (const part of written.parts) {
    const inPart = loggedRows.slice((part.partNumber - 1) * IDS_PER_ENTRY, part.partNumber * IDS_PER_ENTRY);
    const records: EventRecord[] = inPart.map((row) => ({ table: row.facts.table, id: row.id, scope: row.facts.scope, sensitivity: row.facts.sensitivity }));
    await sendEventsOf(request, {
      logEntryId: part.logEntryId, partNumber: part.partNumber, actingUser: caller.objectId, action, outcome: "allowed",
      receipt: entry.receipt, recordCount: toWrite.totalRows ?? loggedRows.length, door: BFF_DOOR, requestId: caller.requestId,
      target: { kind: "records", records }, adminRole: adminRoleOf(user),
    });
  }
  return undefined;
}

/** One change to log around its store call. */
export interface ChangeToLog<T> {
  operation: string;
  action: Action;
  storeTable: string;
  /** The changed record; undefined for a create, whose record does not exist yet. */
  id: string | undefined;
  call: () => Promise<ConnectorResult<T>>;
  /** For a create: the new record's id in the store's reply. Not used when `id` is given: that door chose the id itself (D-05 item 5). */
  newIdOf?: (created: T) => string;
  /**
   * F-034 CR-05: the changed fields before and after, as text, and the setting key. The writer accepts them only for a
   * configuration or totals table and never for an access setting (access-log.ts); a door of any other table leaves them out.
   */
  oldValue?: string;
  newValue?: string;
  settingKey?: string;
  /** F-045 (FR-014): the event word the entry names as its `door` in place of the backend's (a fixed word, never a value). */
  event?: string;
}

/** The part of a change that its entry carries: which table and record, and the values when there are any. */
interface EntryOfChange {
  action: Action;
  storeTable: string;
  id: string | undefined;
  event?: string;
  oldValue?: string;
  newValue?: string;
  settingKey?: string;
}

/** The `allowed` entry of one change; fields a change does not have are left off, as the writer expects. */
function allowedEntryOf(request: AccessRequest, change: EntryOfChange): AccessLogEntryInput {
  const { caller } = request;
  const { action, storeTable, id, oldValue, newValue, settingKey, event } = change;
  return {
    caller: { objectId: caller.objectId }, requestId: caller.requestId, action: LOG_ACTION[action], outcome: "allowed",
    receipt: "action", recordTable: storeTable, recordIds: id === undefined ? [] : [id], recordCount: id === undefined ? 0 : 1,
    detail: entryDetailOf(caller.requestId, adminRoleOf(request.user), event),
    ...(oldValue === undefined ? {} : { oldValue }), ...(newValue === undefined ? {} : { newValue }),
    ...(settingKey === undefined ? {} : { settingKey }),
  };
}

/**
 * F-034 CR-02 (data-model section 8): after a create or edit of a configuration or totals row succeeded, one
 * `admin.action` event for the entry that was written before it. Any other change sends none. A failed send is a
 * diagnostic only, as for every event (sendEventsOf).
 */
async function sendAdminAction(request: AccessRequest, change: EntryOfChange, recordId: string | undefined, logEntryId: string): Promise<void> {
  const kindClass = kindClassOf(change.storeTable);
  const isAdminKind = kindClass === "configuration" || kindClass === "totals";
  if (!isAdminKind || recordId === undefined || (change.action !== "create" && change.action !== "edit")) return;
  const { caller } = request;
  await sendEventsOf(request, {
    logEntryId, partNumber: 1, actingUser: caller.objectId, action: LOG_ACTION[change.action], outcome: "allowed", receipt: "action",
    recordCount: 1, door: BFF_DOOR, requestId: caller.requestId, adminRole: adminRoleOf(request.user), adminAction: change.action,
    // A configuration or totals row has no scope or level of its own: it is hub-wide and general (record-facts.ts).
    target: { kind: "records", records: [{ table: change.storeTable, id: recordId, scope: "hub-wide", sensitivity: "general" }] },
  });
}

/**
 * A change with its entries: the `allowed` entry before the store call (if it cannot be written, nothing is
 * sent to the store, FR-017), and a `failed` entry if the store call then fails. After a successful create or edit of a
 * configuration or totals row it sends one `admin.action` (F-034 CR-02).
 */
export async function withChangeLogged<T>(request: AccessRequest, change: ChangeToLog<T>): Promise<ConnectorResult<T>> {
  const { operation, action, storeTable, id, call, newIdOf } = change;
  const { caller, dependencies } = request;
  const entry = allowedEntryOf(request, change);
  const written = await dependencies.accessLog.write(entry);
  if (!written.written) {
    dependencies.diagnostics.record("log_unavailable", caller.requestId);
    return failure(operation, "log_unavailable");
  }
  const result = await call();
  // A failed change adds a `failed` entry; a failed create names no record, as none exists (pr feedback 1 item 9).
  if (result.status === "failure") {
    // The change did not happen and the reply already says so; a lost `failed` entry is still reported (RD-23).
    if (!(await dependencies.accessLog.write({ ...entry, outcome: "failed" })).written) {
      dependencies.diagnostics.record("log_unavailable", caller.requestId);
    }
  } else {
    let recordId = id;
    if (newIdOf !== undefined) {
      // A create's first entry was written before the record existed, so it names none. Once the store gives the
      // new id, a second entry names it (pr feedback 1 item 9). The record already exists, so if this entry cannot
      // be written now it is held and written later with lateWrite=true (AM-14), never dropped.
      recordId = newIdOf(result.value);
      const named: AccessLogEntryInput = { ...entry, recordIds: [recordId], recordCount: 1 };
      if (!(await dependencies.accessLog.write(named)).written) {
        dependencies.diagnostics.record("log_unavailable", caller.requestId);
        dependencies.accessLog.hold(named);
      }
    }
    await sendAdminAction(request, change, recordId, written.parts[0].logEntryId);
  }
  return result;
}

/** One change of several that one store call makes together, such as the new order of a list (D-05 item 6). */
export type EntryToLog = EntryOfChange & { id: string };

/**
 * Several changes with one store call (a reorder): every `allowed` entry is written first, in order. If one cannot be
 * written the store is not called and each entry already written gets a `failed` entry. If the store call fails, each
 * entry gets a `failed` entry. If it succeeds, each create or edit of a configuration or totals row sends its `admin.action`.
 */
export async function withChangesLogged<T>(
  request: AccessRequest, changes: { operation: string; entries: readonly EntryToLog[]; call: () => Promise<ConnectorResult<T>> },
): Promise<ConnectorResult<T>> {
  const { operation, entries, call } = changes;
  const { caller, dependencies } = request;
  const written: Array<{ entry: AccessLogEntryInput; change: EntryToLog; logEntryId: string }> = [];
  /** A `failed` entry for each one written. A lost `failed` entry is reported and does not stop the others (RD-23). */
  const writeFailedEntries = async (): Promise<void> => {
    for (const { entry } of written) {
      if (!(await dependencies.accessLog.write({ ...entry, outcome: "failed" })).written) dependencies.diagnostics.record("log_unavailable", caller.requestId);
    }
  };
  for (const change of entries) {
    const entry = allowedEntryOf(request, change);
    const result = await dependencies.accessLog.write(entry);
    if (!result.written) {
      dependencies.diagnostics.record("log_unavailable", caller.requestId);
      await writeFailedEntries();
      return failure(operation, "log_unavailable");
    }
    written.push({ entry, change, logEntryId: result.parts[0].logEntryId });
  }
  const result = await call();
  if (result.status === "failure") {
    await writeFailedEntries();
    return result;
  }
  for (const { change, logEntryId } of written) await sendAdminAction(request, change, change.id, logEntryId);
  return result;
}

/** A yes-or-no question the store answers about one record, which is logged each time it is asked. */
export interface QuestionToLog<T> {
  operation: string;
  /** The question's name, such as `hidden_links`. It goes in the entry's detail under `action`, a key F-006 allows. */
  name: string;
  storeTable: string;
  id: string;
  ask: () => Promise<ConnectorResult<T>>;
}

/**
 * Asks, then writes the question's one entry before the answer is used (F-016 CR-F016-09 condition 2): `allowed` when
 * the store answered, `failed` when it did not. The entry never holds the answer. If it cannot be written the answer is
 * not used and the reply is log_unavailable.
 */
export async function withQuestionLogged<T>(request: AccessRequest, question: QuestionToLog<T>): Promise<ConnectorResult<T>> {
  const { operation, name, storeTable, id, ask } = question;
  const { caller, dependencies } = request;
  const answered = await ask();
  const written = await dependencies.accessLog.write({
    caller: { objectId: caller.objectId }, requestId: caller.requestId, action: "read",
    outcome: answered.status === "success" ? "allowed" : "failed",
    receipt: "action", recordTable: storeTable, recordIds: [id], recordCount: 1,
    detail: `${entryDetailOf(caller.requestId, adminRoleOf(request.user))};action=${name}`,
  });
  if (!written.written) {
    dependencies.diagnostics.record("log_unavailable", caller.requestId);
    return failure(operation, "log_unavailable");
  }
  return answered;
}

/** Writes the refusal with the service identity, sends access.denied, and gives the reply for it. */
export async function refuse(
  request: AccessRequest, operation: string, action: Action, table: string | undefined, decision: Decision, id?: string,
): Promise<ConnectorFailureResult> {
  return refuseLogged(request, operation, LOG_ACTION[action], table, decision, id);
}

// ----- F-022 CR-F022-01 I: the three store actions are logged as the scope change is -----

/** The detail key only the store sets, on the entry of an accepted action (`data-model.md` section 1.7). */
const STORE_SET_DETAIL_KEY = "positionEvent";

/** Whether a LogDetail carries the key the store sets; the store refuses such a call, and the hub never sends one. */
export function refusesStoreSetKey(detail: string): boolean {
  return detail.split(";").some((pair) => pair.slice(0, pair.indexOf("=")) === STORE_SET_DETAIL_KEY);
}

/** The LogDetail the hub passes to an action: its door and the request id, and the administrator role when one is held. */
export function positionActionDetailOf(door: string, requestId: string, adminRole?: "hub_administrator" | "support_admin"): string {
  return entryDetailOf(requestId, adminRole, door);
}

/** The categories after which the store wrote its own entry, or may have, so the hub writes none: a refusal, or an unknown outcome. */
const STORE_LOGGED: readonly SharedErrorCategory[] = ["log_unavailable", "timeout", "throttled", "refused", "not_allowed", "forbidden", "not_found"];

/**
 * An action the store did not make for a reason of the backend's side (a stale version, a bad reply, the store down) gets a
 * `failed` entry, so the log never lacks a change that was tried (SC-009). The hub writes no `allowed` entry of its own: the
 * store writes that one, inside the action's step.
 */
export async function logPositionActionFailure(
  request: AccessRequest, action: "read" | "edit" | "approve", category: SharedErrorCategory, storeTable: string, id: string, detail: string,
): Promise<void> {
  if (STORE_LOGGED.includes(category)) return;
  await request.dependencies.accessLog.write({
    caller: { objectId: request.caller.objectId }, requestId: request.caller.requestId, action, outcome: "failed",
    receipt: "action", recordTable: storeTable, recordIds: [id], recordCount: 1, detail,
  });
}

/** As refuse, for a log action that is not one of the access-model actions (the scope change). */
export async function refuseLogged(
  request: AccessRequest, operation: string, logAction: NonNullable<AccessLogEntryRow["action"]>, table: string | undefined,
  decision: Decision, id?: string,
): Promise<ConnectorFailureResult> {
  if (decision.allowed) throw new Error("refuse called with an allowed decision");
  const { caller, dependencies } = request;
  // The refusal's events go through sendEventsOf too, so a sender that fails never changes the reply (T-EVT-02).
  const logged = await logRefusal({ accessLog: dependencies.accessLog, sendEvents: (facts) => sendEventsOf(request, facts) }, {
    objectId: caller.objectId, requestId: caller.requestId, action: logAction, receipt: decision.receipt, recordTable: table, recordId: id,
    adminRole: adminRoleOf(request.user),
  });
  // A refusal that cannot be logged is still a refusal, but the caller is told the log is down (FR-017).
  if (!logged) return failure(operation, "log_unavailable");
  return failure(operation, categoryOf(operation, decision), undefined, decision.reason === "change_in_progress" ? "change_in_progress" : undefined);
}
