// The read operations of AccessControlledRecords (T048, T059, T118; FR-002, FR-003, FR-006, FR-008 to FR-010, FR-016,
// FR-017, FR-029; contracts/access-model-port.md section 3). Each read takes the role step first, then reads as the
// user. The store also enforces scope, clearance and column security as the user. Every row it returns is checked
// again here with the hub's own rule (the second check, research R-01): a row the hub would not show is dropped and
// written as one payload-free `access.mismatch` diagnostic, and every hidden field is returned as null.
import type { ListQuery, SearchHit, SearchOptions, StoredRecord, RecordFields } from "../../../../connectors/record-store/port";
import type { ChangeHistoryEntry } from "../../../../connectors/record-store/mapping";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import {
  canSee, decideAction, isAnotherUsersDraft, isAnotherUsersRow, kindClassOf, refusal, type Action, type RecordFacts, type UserAccess,
} from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { failure, roleStep, userAccess, type AccessRequest } from "./access-request";
import { logReturnedRows, refuse } from "./access-logging-steps";
import { factFieldsOf, factsOf, hiddenFieldsOf, masked, storeTableOf, withFactFields } from "./record-facts";

/**
 * F-016 CR-F016-02 A: the owner of the draft interaction a link points at; undefined when it points at nothing draft.
 * Read as the user. A read that failed for any reason but "not found" cannot be judged, so the draft counts as
 * nobody's (fail closed): the link is dropped.
 */
async function draftOwnerOfArtefact(request: AccessRequest, artefact: unknown): Promise<string | undefined> {
  if (typeof artefact !== "string") return undefined;
  const known = draftOwnersAsked.get(request)?.get(artefact);
  if (known !== undefined) return known.owner;
  const read = await request.store.readRecord("interaction", artefact, ["status", "responsiblePerson"]);
  const owner = read.status === "failure"
    ? (read.error.category === "not_found" ? undefined : NOBODY)
    : (read.value.status === "draft" ? String(read.value.responsiblePerson ?? NOBODY) : undefined);
  // One answer per artefact for the life of the request: a page of links often points at the same interaction.
  const answers = draftOwnersAsked.get(request) ?? new Map<string, { owner: string | undefined }>();
  answers.set(artefact, { owner });
  draftOwnersAsked.set(request, answers);
  return owner;
}
const NOBODY = "";

/**
 * Tells the request who owns each draft among interactions it has already read as the user, so reading their links does
 * not read each interaction again (F-016 NFR-PERF-10: a timeline page of 25 stays within 14 store calls). Only rows this
 * request was given by F-006's own reads are passed, so the answer is the one a fresh read would give.
 */
export function rememberDraftOwners(request: AccessRequest, interactions: ReadonlyArray<{ id: string; status: unknown; responsiblePerson: unknown }>): void {
  const answers = draftOwnersAsked.get(request) ?? new Map<string, { owner: string | undefined }>();
  for (const { id, status, responsiblePerson } of interactions) {
    answers.set(id, { owner: status === "draft" ? String(responsiblePerson ?? NOBODY) : undefined });
  }
  draftOwnersAsked.set(request, answers);
}
const draftOwnersAsked = new WeakMap<AccessRequest, Map<string, { owner: string | undefined }>>();

/**
 * F-021 CR-F021-12: a caller that reads links only to get commitment ids says so, and the second check then skips the
 * `srih_interactions(<id>)` read for each link's artefact (a commitment is never a draft interaction).
 *
 * What the check still covers for those links: the role step, the store as the user (scope, clearance), the hub's own
 * scope and sensitivity rule, owner-only rows, masking and the access log. What it does not cover: that the artefact is
 * not another user's draft interaction. The caller must therefore use the artefact only as a commitment id and read the
 * commitment as the user, which has its own check; the id of a draft interaction finds no commitment.
 */
export interface ReadOptions {
  artefactsAreCommitmentIds?: boolean;
  /**
   * F-031 T115: a caller that counts a link only when its artefact is an interaction it reads again as the user, in one batch
   * (`contactOf`), says so, and the second check then skips the read of each link's artefact. A link to another user's draft is
   * then in the reply, but its interaction is not in the batch read (F-006 leaves another user's draft out of that read as well),
   * so the caller counts nothing for it. The caller must never show or use such a link's artefact without that batch read.
   */
  artefactsReadAgainAsTheUser?: boolean;
}

/** The facts of one stored row; a link's facts also say whose draft it points at, if it does. */
async function factsWithDraft(request: AccessRequest, table: TableName, row: RecordFields, options: ReadOptions = {}): Promise<RecordFacts> {
  const readsDraft = table === "link" && options.artefactsAreCommitmentIds !== true && options.artefactsReadAgainAsTheUser !== true;
  return factsOf(table, row, readsDraft ? await draftOwnerOfArtefact(request, row.artefact) : undefined);
}

/**
 * The rows of one reply the hub's own rule lets the user see, masked. Each dropped row is an `access.mismatch`.
 * Another user's draft, and a link to one, are dropped like a row out of scope (CR-F016-02 A, the second check), and
 * so is another user's row of an owner-only table (F-018 CR-F018-02 A).
 */
async function secondCheck<Row extends RecordFields>(
  request: AccessRequest, user: UserAccess, table: TableName, rows: readonly Row[], options: ReadOptions = {},
): Promise<Row[]> {
  const hidden = hiddenFieldsOf(user, table);
  const kept: Row[] = [];
  for (const row of rows) {
    const facts = await factsWithDraft(request, table, row, options);
    const mayShow = canSee(user, facts.scope, facts.sensitivity) && !isAnotherUsersDraft(user, facts) && !isAnotherUsersRow(user, facts);
    if (mayShow) kept.push(masked(row, hidden));
    else request.dependencies.diagnostics.record("access.mismatch", request.caller.requestId);
  }
  return kept;
}

/**
 * What F-006 adds to a list of interactions, whatever the caller asked: `draftOwner` = the caller, and a keyword search
 * that leaves out every field hidden from the caller (FR-011, FR-012). No other table takes these options.
 */
function asTheUserMaySearch(table: TableName, user: UserAccess, query: ListQuery): ListQuery {
  if (table !== "interaction") return query;
  const hidden = query.textContains === undefined ? [] : hiddenFieldsOf(user, table);
  return { ...query, draftOwner: user.hubUserId, ...(hidden.length === 0 ? {} : { textSkips: hidden }) };
}

/** A filter on a hidden field would tell its value by what it finds, so it is refused, naming the field (FR-010). */
function hiddenFilterOf(user: UserAccess, table: TableName, query: ListQuery): string | undefined {
  const hidden = hiddenFieldsOf(user, table);
  return Object.keys(query.where ?? {}).find((field) => hidden.includes(field));
}

/** The role step and the hidden-field filter check of a read of many rows. */
async function beforeManyRows(
  request: AccessRequest, operation: string, action: Action, table: TableName, query: ListQuery,
): Promise<UserAccess | ConnectorFailureResult> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, action, kindClassOf(storeTable), storeTable);
  if (early) return refuse(request, operation, action, storeTable, early);
  const hiddenField = hiddenFilterOf(user, table, query);
  return hiddenField === undefined ? user : failure(operation, "bad_data", hiddenField);
}

/** Opens one record by id: the role step, the store read as the user, then the hub's own rule and masking. */
export async function readOne(request: AccessRequest, table: TableName, id: string, fields?: string[]): Promise<ConnectorResult<StoredRecord>> {
  const user = await userAccess(request);
  const storeTable = storeTableOf(table);
  const early = roleStep(user, "view", kindClassOf(storeTable), storeTable);
  if (early) return refuse(request, "read", "view", storeTable, early, id);
  const result = await request.store.readRecord(table, id, withFactFields(table, fields));
  // The store answers a record the user may not see as missing (RS-09). Both are refusals with receipt `scope`,
  // logged alike, so the entry never shows whether the record exists (AM-04, R-13, T-RCP-02).
  if (result.status === "failure" && result.error.category === "not_found") return refuse(request, "read", "view", storeTable, refusal("not_found"), id);
  if (result.status === "failure") return result;
  const decision = decideAction(user, "view", await factsWithDraft(request, table, result.value));
  if (!decision.allowed) {
    // The store gave the user a row the hub's rule refuses: report it, then reply as for a missing record.
    request.dependencies.diagnostics.record("access.mismatch", request.caller.requestId);
    return refuse(request, "read", "view", storeTable, decision, id);
  }
  const value = masked(result.value, hiddenFieldsOf(user, table));
  return (await logReturnedRows(request, { operation: "read", action: "read", user, table, rows: [value] })) ?? { ...result, value };
}

/** Lists the records of one table the user may see, masked and logged. */
export async function listRecords(
  request: AccessRequest, table: TableName, query: ListQuery, options: ReadOptions = {},
): Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>> {
  const checked = await beforeManyRows(request, "list", "view", table, query);
  if ("status" in checked) return checked;
  const listed = await request.store.listRecords(table, { ...asTheUserMaySearch(table, checked, query), fields: withFactFields(table, query.fields) });
  if (listed.status === "failure") return listed;
  const records = await secondCheck(request, checked, table, listed.value.records, options);
  return (await logReturnedRows(request, { operation: "list", action: "read", user: checked, table, rows: records }))
    ?? { ...listed, value: { ...listed.value, records } };
}

/** Keyword search across the business record kinds: only the hits the user may see, counted on this page. */
export async function searchRecords(
  request: AccessRequest, keyword: string, options?: SearchOptions,
): Promise<ConnectorResult<{ hits: SearchHit[]; count: number; nextCursor?: string; droppedAHit?: boolean }>> {
  // Search reaches the business record kinds only, so the role step is the view right on the business class.
  const user = await userAccess(request);
  const early = roleStep(user, "view", "business");
  if (early) return refuse(request, "search", "view", undefined, early);
  // F-016 CR-F016-02 A: the caller's own id, never one the caller gave, so a store that can leave drafts out does so.
  const found = await request.store.searchRecords(keyword, { ...options, draftOwner: user.hubUserId });
  if (found.status === "failure") return found;
  // A hit names a record but not its scope, so each is checked against the record's own facts.
  const hits: SearchHit[] = [];
  const keptByTable = new Map<TableName, StoredRecord[]>();
  for (const hit of found.value.hits) {
    const read = await request.store.readRecord(hit.table, hit.id, factFieldsOf(hit.table));
    const facts = read.status === "success" ? factsOf(hit.table, read.value) : undefined;
    if (read.status === "success" && facts && canSee(user, facts.scope, facts.sensitivity) && !isAnotherUsersDraft(user, facts)) {
      hits.push(hit);
      keptByTable.set(hit.table, [...(keptByTable.get(hit.table) ?? []), read.value]);
    } else {
      request.dependencies.diagnostics.record("access.mismatch", request.caller.requestId);
    }
  }
  // A kept hit is a read: it goes through loggedReadOf and its entry is written before the reply (T118,
  // FR-016, FR-017). The rows carry only their facts, so a hit never counts as opening an opinion field.
  for (const [table, rows] of keptByTable) {
    const notLogged = await logReturnedRows(request, { operation: "search", action: "read", user, table, rows });
    if (notLogged) return notLogged;
  }
  // ASSUMPTION (FR-029, SC-013, Q7): the store's total also counts matches on pages the hub has not checked, so
  // it may include records the user may not see. The total is therefore the visible hits of this page only.
  // Decision 14 (security lead, pr feedback 2): when this page dropped a hit, its cursor is dropped too, so "more
  // follow" never hints that hidden records matched. The user searches again with a narrower keyword instead.
  const { nextCursor, ...page } = found.value;
  const droppedAHit = hits.length < found.value.hits.length;
  // F-015: a role-lens search must know that it stopped for this reason, to tell the person its list may be short (W2).
  return { ...found, value: { ...page, hits, count: hits.length, ...(droppedAHit || nextCursor === undefined ? {} : { nextCursor }), ...(droppedAHit && nextCursor !== undefined ? { droppedAHit: true } : {}) } };
}

/** The records of one table changed since a change token, read as the user, checked and logged. */
export async function changesSince(
  request: AccessRequest, table: TableName, changeToken?: string,
): Promise<ConnectorResult<{ changed: StoredRecord[]; nextChangeToken: string }>> {
  const checked = await beforeManyRows(request, "changesSince", "view", table, {});
  if ("status" in checked) return checked;
  const changes = await request.store.listChangesSince(table, changeToken);
  if (changes.status === "failure") return changes;
  // F-005's change feed names each changed record by id only, so each is read as the user to get its fields
  // and its scope and level for the second check. A removed record (no version) and one the store no longer
  // gives this user cannot be judged, so they are left out (fail closed).
  const read: StoredRecord[] = [];
  for (const entry of changes.value.changed) {
    if (entry.version === "") continue;
    const one = await request.store.readRecord(table, entry.id, withFactFields(table, undefined));
    if (one.status === "success") read.push(one.value);
  }
  const changed = await secondCheck(request, checked, table, read);
  return (await logReturnedRows(request, { operation: "changesSince", action: "read", user: checked, table, rows: changed }))
    ?? { ...changes, value: { ...changes.value, changed } };
}

/** The change history of one record. */
export async function readChangeHistory(request: AccessRequest, table: TableName, id: string): Promise<ConnectorResult<ChangeHistoryEntry[]>> {
  // The history of a record is shown only to a user who may see the record itself.
  const opened = await readOne(request, table, id);
  if (opened.status === "failure") return opened;
  return request.store.readChangeHistory(table, id);
}

/**
 * F-033 T074: the same export decision as `exportRows`, for a list of many pages. It reads page after page as the user, decides
 * each row, masks, and writes ONE log entry for the whole export (FR-032), not one per page. `mayLeave` is the caller's own rule of
 * what the destination may hold (F-033: general level, not ring-fenced): a row it refuses is counted in `leftOut` and is neither
 * returned nor logged, because it does not leave. A list with more than `limit` rows that leave is not exported at all: nothing is
 * logged because nothing leaves, and the answer says so (`tooMany`). `hiddenFields` names the fields hidden from the user, so
 * the caller can leave those columns out.
 */
export async function exportAllRows(
  request: AccessRequest, table: TableName, query: ListQuery, limit: number, mayLeave: (record: StoredRecord) => boolean,
): Promise<ConnectorResult<{ rows: StoredRecord[]; count: number; leftOut: number; tooMany: boolean; hiddenFields: string[] }>> {
  const checked = await beforeManyRows(request, "export", "export", table, query);
  if ("status" in checked) return checked;
  const hiddenFields = hiddenFieldsOf(checked, table);
  const rows: StoredRecord[] = [];
  let leftOut = 0;
  let firstRefusal: { decision: ReturnType<typeof decideAction> } | undefined;
  let cursor: string | undefined;
  let last: Awaited<ReturnType<typeof request.store.listRecords>>;
  do {
    last = await request.store.listRecords(table, { ...asTheUserMaySearch(table, checked, query), cursor, fields: withFactFields(table, query.fields) });
    if (last.status === "failure") return last;
    const visible = await secondCheck(request, checked, table, last.value.records);
    for (const record of visible) {
      const decision = decideAction(checked, "export", factsOf(table, record));
      if (!decision.allowed) firstRefusal ??= { decision };
      else if (mayLeave(record)) rows.push(record);
      else leftOut += 1;
    }
    if (rows.length > limit) return { ...last, operation: "export", value: { rows: [], count: 0, leftOut, tooMany: true, hiddenFields } };
    cursor = last.value.nextCursor;
  } while (cursor !== undefined);
  if (rows.length === 0 && leftOut === 0 && firstRefusal && !firstRefusal.decision.allowed) return refuse(request, "export", "export", storeTableOf(table), firstRefusal.decision);
  const refusedRest = firstRefusal && !firstRefusal.decision.allowed ? firstRefusal.decision.receipt : undefined;
  return (await logReturnedRows(request, { operation: "export", action: "export", user: checked, table, rows, refusedRest }))
    ?? { ...last, operation: "export", value: { rows, count: rows.length, leftOut, tooMany: false, hiddenFields } };
}

/** Exports the rows of one table the user may export, masked; every export is logged. */
export async function exportRows(
  request: AccessRequest, table: TableName, query: ListQuery,
): Promise<ConnectorResult<{ rows: StoredRecord[]; count: number }>> {
  const checked = await beforeManyRows(request, "export", "export", table, query);
  if ("status" in checked) return checked;
  const listed = await request.store.listRecords(table, { ...asTheUserMaySearch(table, checked, query), fields: withFactFields(table, query.fields) });
  if (listed.status === "failure") return listed;
  const visible = await secondCheck(request, checked, table, listed.value.records);
  // Export is decided row by row: an engager exports only their own records (FS 2.2).
  const decisions = visible.map((record) => ({ record, decision: decideAction(checked, "export", factsOf(table, record)) }));
  const rows = decisions.filter((entry) => entry.decision.allowed).map((entry) => entry.record);
  const firstRefusal = decisions.find((entry) => !entry.decision.allowed);
  if (rows.length === 0 && firstRefusal) return refuse(request, "export", "export", storeTableOf(table), firstRefusal.decision);
  // Every export is logged, whatever it holds (FR-015). The count is of the rows the user gets (FR-029). When
  // some rows were refused, the entry names the refusal's receipt; if it cannot be written, nothing is returned.
  const refusedRest = firstRefusal && !firstRefusal.decision.allowed ? firstRefusal.decision.receipt : undefined;
  return (await logReturnedRows(request, { operation: "export", action: "export", user: checked, table, rows, refusedRest }))
    ?? { ...listed, operation: "export", value: { rows, count: rows.length } };
}
