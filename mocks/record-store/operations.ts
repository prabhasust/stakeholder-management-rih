// The record operations of the records mock: list (and track changes), read, create or change,
// delete and associate (FR-002, FR-028, FR-029, FR-030, FR-034, SIM-MCK-07). Each returns a Reply;
// the HTTP layer sends it. RS-09 and RS-10 apply to every route here; RS-11 and RS-12 to writes.
import type { IncomingHttpHeaders } from "node:http";
import { canSeeRow, isColumnHiddenFrom } from "./access-rules";
import { isOwnerOnlyTable, prepareOwnedCreate, refuseOwnedChange, refuseOwnedDelete } from "./capture-owner-rule";
import { refuseUserWriteOfLog } from "./ai-suggestion-user-rule";
import { hubUserOf } from "./draft-rule";
import { isPartyOnlyTable, refuseCreateInAnotherName } from "./party-only-rule";
import { isNotificationTable, judgeNotificationCreate, keepFirstReadMark, refuseNotificationChange } from "./notification-rules";
import { alternateKeyOf, columnNamesOf, idColumnOf } from "./columns";
import { malformedPage, pageSizeForFault, withDuplicateRow } from "./faults";
import {
  paginate, parseCounterToken, parseFilter, parseOrderBy, parsePrefer, parseSelect, QueryError, sortRows,
  withQueryParameter, withoutQueryParameters, type PreferOptions, type RowPredicate,
} from "./odata-query";
import {
  API_BASE, canSeeStoredRow, etagOf, findVisibleRow, headerText, recordAddress, type OperationContext,
} from "./operation-context";
import { judgeCreate, judgeUpdate, refuseClosedTable, refuseReturnReasonRead, withRefusalEntry } from "./position-rules";
import { checkAccessLogCreate, prepareCreate, prepareReferenceCreate, refuseAccessLogWriter, refuseChange, withRiskRating } from "./record-rules";
import { refuseDeleteByPrivilege, refuseUpdateByPrivilege, refuseUpdateOfAppendOnly } from "./table-privileges";
import { judgeWatchWrite, refuseWatchDelete } from "./watch-rules";
import { badRequestReply, ERROR_CODES, errorReply, forbiddenReply, notFoundReply, preconditionFailedReply, type Reply } from "./reply";
import { ACCESS_LOG_ENTITY_SET, accessOf, ARCHIVED_STATE, type ColumnValues, type RecordStore, type StoredRow } from "./store";

/** F-034 RS-35: the table of usage marks, which only the backend service identity creates in. */
export const WEEKLY_ACTIVITY_ENTITY_SET = "srih_weeklyactivities";

// A record's address, with or without the host and the Web API path, as the real service accepts it.
const ASSOCIATION_TARGET = /^(?:https:\/\/[^/]+)?(?:\/api\/data\/v9\.2)?\/[a-z_]+\([0-9a-f-]{36}\)$/;
const NAVIGATIONS = ["srih_interaction_topic", "srih_interaction_document", "srih_document_topic", "srih_commitment_consulted", "srih_commitment_informed"];
// The table each relationship leads to, so a related row can be found from the address the association stored.
const NAVIGATION_TARGET_SET: Record<string, string> = {
  srih_interaction_topic: "srih_topics", srih_interaction_document: "srih_documents", srih_document_topic: "srih_topics",
  srih_commitment_consulted: "contacts", srih_commitment_informed: "contacts",
};
// The table each relationship hangs from, so `listRelated` serves only the pairs the contract declares: an interaction's
// topics (F-016) and documents (F-018), a commitment's consulted and informed people (F-021), and a document's topics (F-024).
const NAVIGATION_OWNER_SET: Record<string, string> = {
  srih_interaction_topic: "srih_interactions", srih_interaction_document: "srih_interactions", srih_document_topic: "srih_documents",
  srih_commitment_consulted: "srih_commitments", srih_commitment_informed: "srih_commitments",
};
/** The topics relationship of the tables that have one: an interaction (F-016) and a document (F-024). */
const TOPICS_NAVIGATION_OF_SET: Record<string, string> = { srih_interactions: "srih_interaction_topic", srih_documents: "srih_document_topic" };

// RS-10: a column the caller may not read reads as null, in a filter as in a reply, so a filter on a
// hidden column cannot be used to find out its value.
function viewOf(row: StoredRow, context: OperationContext): ColumnValues {
  const view: ColumnValues = {};
  for (const [column, value] of Object.entries(row.columns)) {
    view[column] = isColumnHiddenFrom(context.user, row.entitySet, column, row.columns) ? null : value;
  }
  return view;
}

function shapeRow(row: StoredRow, selected: string[], context: OperationContext): ColumnValues {
  const shaped: ColumnValues = { "@odata.etag": etagOf(row) };
  for (const column of selected.filter((name) => !name.startsWith("@"))) {
    if (isColumnHiddenFrom(context.user, row.entitySet, column, row.columns)) shaped[column] = null;
    else if (column in row.columns) shaped[column] = row.columns[column];
  }
  return shaped;
}

function selectedColumns(context: OperationContext, entitySet: string): string[] {
  const selected = parseSelect(context.query.get("$select"));
  const declared = columnNamesOf(entitySet);
  const unknown = selected.find((column) => !column.startsWith("@") && !declared.includes(column));
  if (unknown) throw new QueryError(`Could not find a property named '${unknown}'.`);
  return selected;
}

/**
 * F-014 (`Above`, `Under`): the ancestors or descendants of an organisation over the whole table, worked out once per
 * call. Visibility is not applied here; `matchingRows` applies it afterwards, so a hidden middle level is left out
 * while the visible levels beyond it are still found (FR-020, FR-024). A loop in the parents stops, never repeats.
 */
function hierarchyReader(store: RecordStore): (direction: "Above" | "Under", id: string) => ReadonlySet<string> {
  const parentOf = new Map(store.rowsOf("accounts").map((row) => [row.id, row.columns._parentaccountid_value as string | undefined]));
  const found = new Map<string, ReadonlySet<string>>();
  return (direction, id) => {
    const key = `${direction}:${id}`;
    const cached = found.get(key);
    if (cached) return cached;
    const result = new Set<string>();
    if (direction === "Above") {
      for (let parent = parentOf.get(id); parent && !result.has(parent); parent = parentOf.get(parent)) result.add(parent);
    } else {
      const waiting = [id];
      while (waiting.length > 0) {
        const current = waiting.pop() as string;
        for (const [child, parent] of parentOf) {
          if (parent === current && !result.has(child)) { result.add(child); waiting.push(child); }
        }
      }
    }
    found.set(key, result);
    return result;
  };
}

// The caller's rows that the filter keeps. A filter is read before any row is looked at.
function matchingRows(context: OperationContext, entitySet: string, includeArchived: boolean): StoredRow[] {
  const filterText = context.query.get("$filter");
  const predicate: RowPredicate | undefined = filterText === null ? undefined : parseFilter(filterText);
  // Archived records are left out unless the filter itself asks about the state (RS-12). A `statecode` that names a
  // member of a collection (`l/statecode` inside `any()`) is about that member, not about the outer row.
  const keepsArchived = includeArchived || (filterText !== null && /(?<![/\w])statecode/.test(filterText));
  const idColumn = idColumnOf(entitySet);
  const filterContext = {
    // RS-09 and RS-20: the links the caller may see, so a link to another user's draft is not matched.
    linksOf: (row: ColumnValues) => context.store.linksOfArtefact(row[idColumn] as string)
      .filter((link) => canSeeStoredRow(context, link))
      .map((link) => viewOf(link, context)),
    relatedOf: (navigation: string, row: ColumnValues) => relatedRows(context, navigation, row[idColumn] as string)
      .map((related) => viewOf(related, context)),
    hierarchyOf: entitySet === "accounts" ? hierarchyReader(context.store) : undefined,
  };
  return context.store.rowsOf(entitySet)
    .filter((row) => canSeeStoredRow(context, row))
    .filter((row) => keepsArchived || row.columns.statecode !== ARCHIVED_STATE)
    .filter((row) => predicate === undefined || predicate(viewOf(row, context), filterContext));
}

function deletedEntity(context: OperationContext, entitySet: string, id: string, reason: "deleted" | "changed"): ColumnValues {
  return { "@odata.context": `${context.origin}${API_BASE}/$metadata#${entitySet}/$deletedEntity`, id, reason };
}

// Changes since a delta token. A record that left the default view by archive shows as "changed"; one
// deleted shows as "deleted". A change to a record the caller may not see is left out (RS-09).
function changeEntries(context: OperationContext, entitySet: string, selected: string[], token: number): ColumnValues[] {
  const { deleted } = context.store.changesSince(entitySet, token);
  const saved = matchingRows(context, entitySet, true).filter((row) => row.version > token);
  const savedEntries = saved.map((row) => (row.columns.statecode === ARCHIVED_STATE
    ? deletedEntity(context, entitySet, row.id, "changed")
    : shapeRow(row, selected, context)));
  const deletedEntries = deleted
    .filter((notice) => canSeeRow(context.user, notice.access))
    .map((notice) => deletedEntity(context, entitySet, notice.id, "deleted"));
  return [...savedEntries, ...deletedEntries];
}

function pageReply(context: OperationContext, entitySet: string, entries: ColumnValues[], prefer: PreferOptions): Reply {
  const page = paginate(entries, parseCounterToken(context.query.get("$skiptoken")), pageSizeForFault(context.faultMode, prefer.pageSize));
  const linkTo = (query: string): string => `${context.origin}${context.pathname}?${query}`;
  const withoutSkip = withoutQueryParameters(context.rawQuery, ["$skiptoken"]);
  const body: Record<string, unknown> = {
    "@odata.context": `${context.origin}${API_BASE}/$metadata#${entitySet}`,
    value: context.faultMode === "duplicate" ? withDuplicateRow(page.items) : page.items,
  };
  if (page.nextSkip !== undefined) {
    body["@odata.nextLink"] = linkTo(withQueryParameter(withoutSkip, "$skiptoken", String(page.nextSkip)));
  } else if (prefer.trackChanges || context.query.has("$deltatoken")) {
    // The last page carries the point to ask from next time.
    const withoutDelta = withoutQueryParameters(withoutSkip, ["$deltatoken"]);
    body["@odata.deltaLink"] = linkTo(withQueryParameter(withoutDelta, "$deltatoken", String(context.store.currentSequence())));
  }
  return { status: 200, body, headers: prefer.trackChanges ? { "Preference-Applied": "odata.track-changes" } : undefined };
}

/**
 * The rows in the order `$orderby` asks for (F-013 CR-F013-01), or as saved when it is absent. A sort on a column
 * hidden from the caller, in any row, is refused naming the rule and column, because the order would tell the value.
 */
function orderedRows(context: OperationContext, entitySet: string, rows: StoredRow[]): StoredRow[] {
  const orderByText = context.query.get("$orderby");
  if (orderByText === null) return rows;
  const idColumn = idColumnOf(entitySet);
  const orderBy = parseOrderBy(orderByText, idColumn);
  const sortColumns = [orderBy.column, ...(orderBy.then ? [orderBy.then.column] : [])];
  for (const column of sortColumns) {
    if (!columnNamesOf(entitySet).includes(column)) throw new QueryError(`Could not find a property named '${column}'.`);
    const hidden = isColumnHiddenFrom(context.user, entitySet, column)
      || rows.some((row) => isColumnHiddenFrom(context.user, entitySet, column, row.columns));
    if (hidden) throw new HiddenSortError(column);
  }
  return sortRows(rows, (row, column) => (column === idColumn ? row.id : row.columns[column]), orderBy, idColumn);
}

class HiddenSortError extends Error {
  public constructor(public readonly column: string) {
    super(`SRIH:RS-10:${column} A sort on a column hidden from the caller is not allowed.`);
  }
}

/** listRecords and listChangesSince: one page of rows the caller may see, or the changes since a delta token. */
export function listRecords(context: OperationContext, entitySet: string): Reply {
  // RS-44 (F-022): no signed-in user reads a return reason, so a list of them is refused, not empty.
  const closed = refuseReturnReasonRead(entitySet);
  if (closed) return closed;
  if (context.faultMode === "bad_data") return malformedPage(context.store.malformedFixture());
  try {
    const selected = selectedColumns(context, entitySet);
    const prefer = parsePrefer(headerText(context.headers.prefer));
    const deltaToken = context.query.get("$deltatoken");
    const entries = deltaToken === null
      ? orderedRows(context, entitySet, matchingRows(context, entitySet, false)).map((row) => expanded(context, row, shapeRow(row, selected, context)))
      : changeEntries(context, entitySet, selected, parseCounterToken(deltaToken));
    return pageReply(context, entitySet, entries, prefer);
  } catch (error) {
    if (error instanceof QueryError || error instanceof HiddenSortError) return badRequestReply(error.message);
    throw error;
  }
}

/**
 * F-016 CR-F016-09: `$expand` of an interaction's topics on a list, the one expansion the mock serves. Each row gets the
 * topics the caller may see, with the columns asked for.
 */
function expanded(context: OperationContext, row: StoredRow, shaped: ColumnValues): ColumnValues {
  const expand = context.query.get("$expand");
  if (expand === null) return shaped;
  const asked = /^(srih_interaction_topic|srih_document_topic)\(\$select=([a-z_,]+)\)$/.exec(expand);
  if (!asked || TOPICS_NAVIGATION_OF_SET[row.entitySet] !== asked[1]) throw new QueryError("This $expand is not supported.");
  const columns = asked[2].split(",");
  return { ...shaped, [asked[1]]: relatedRows(context, asked[1], row.id).map((topic) => shapeRow(topic, columns, context)) };
}

/** readRecord: one row by id. A hidden record and a missing one get the same 404 (RS-09). */
export function readRecord(context: OperationContext, entitySet: string, id: string): Reply {
  const closed = refuseReturnReasonRead(entitySet);
  if (closed) return closed;
  if (context.faultMode === "bad_data") return { status: 200, body: context.store.malformedFixture() };
  try {
    const selected = selectedColumns(context, entitySet);
    const row = findVisibleRow(context, entitySet, id);
    if (!row) return notFoundReply();
    return { status: 200, body: shapeRow(row, selected, context), headers: { ETag: etagOf(row) } };
  } catch (error) {
    if (error instanceof QueryError) return badRequestReply(error.message);
    throw error;
  }
}

// The reply to a save carries the new version as `ETag`, so the connector need not read the record back
// ([Confirm] with DEC-F005-15: whether the real service sends it on a 204).
function savedReply(context: OperationContext, row: StoredRow): Reply {
  return { status: 204, headers: { "OData-EntityId": recordAddress(context, row.entitySet, row.id), ETag: etagOf(row) } };
}

/** Whether a stored row already has the alternate key this body carries. A table with no alternate key never does. */
function holdsAlternateKey(context: OperationContext, entitySet: string, body: ColumnValues): boolean {
  const key = alternateKeyOf(entitySet);
  if (key.length === 0) return false;
  return context.store.rowsOf(entitySet).some((row) => key.every((column) => row.columns[column] === body[column]));
}

function createRecord(context: OperationContext, entitySet: string, id: string, body: ColumnValues): Reply {
  // RS-21 first: a create naming another user is answered before the store looks at anything.
  const owned = prepareOwnedCreate(context.userId, entitySet, body);
  if (owned.refusal) return owned.refusal;
  // RS-37 (F-035): a follow, mention or noted mark is written in the caller's own name only.
  const inAnotherName = refuseCreateInAnotherName(hubUserOf(context.user), entitySet, body);
  if (inAnotherName) return inAnotherName;
  // The caller picked the id, so a retried create must not make a second record (412 = it exists).
  if (context.store.find(entitySet, id)) return preconditionFailedReply("A record with this id already exists.");
  // F-032 (RS-47): who may raise a notification for whom, and the `teamsAllowed` the store works out.
  const notification = isNotificationTable(entitySet) ? judgeNotificationCreate(context, owned.body) : { body: owned.body };
  if ("refusal" in notification && notification.refusal) return notification.refusal;
  // F-022 (RS-39, RS-41 to RS-43): the rules of positions, their versions, links to them and issue-interaction rows.
  const judged = judgeCreate(context, entitySet, notification.body);
  if (judged.refusal) return judged.refusal;
  const outcome = prepareCreate(context, entitySet, id, judged.body);
  if (outcome.refusal) return outcome.refusal;
  // The alternate key is the real store's guard against two writers who both looked first: the second create is refused.
  if (holdsAlternateKey(context, entitySet, outcome.body)) return preconditionFailedReply("A record with this alternate key already exists.");
  const saved = context.store.insert(entitySet, id, outcome.body, context.userId);
  judged.afterSave?.(saved);
  return savedReply(context, saved);
}

function changeRecord(context: OperationContext, row: StoredRow, body: ColumnValues): Reply {
  // RS-14 first: a role that may not make the change is told so before any other rule is read.
  const refusal = refuseUpdateByPrivilege(row.entitySet, body) ?? refuseChange(context, row, body) ?? refuseOwnedChange(row, body)
    ?? refuseNotificationChange(row, body);
  if (refusal) return refusal;
  // F-032 RS-48: a repeat of the read mark keeps the first value and changes nothing.
  if (row.entitySet === "srih_notifications" && Object.keys(keepFirstReadMark(row, body)).length === 0) return savedReply(context, row);
  // F-022 (RS-39, RS-41): only the writes of data-model 2.1 and 2.2, and only from the audience of an open version.
  const judged = judgeUpdate(context, row, body);
  if (judged.refusal) return judged.refusal;
  context.store.change(row, withRiskRating(row.entitySet, judged.body, row.columns), context.userId);
  judged.afterSave?.(row);
  return savedReply(context, row);
}

/** writeRecord: create (`If-None-Match: *`), change (`If-Match`) or archive (`statecode` 1). */
export function writeRecord(context: OperationContext, entitySet: string, id: string, body: ColumnValues): Reply {
  const isCreate = headerText(context.headers["if-none-match"]) === "*";
  // F-022: a plain write that one of RS-39 and RS-41 to RS-44 refuses leaves a `refused` access log entry (data-model 1.7).
  return withRefusalEntry(context, entitySet, id, isCreate, judgeWrite(context, entitySet, id, body, isCreate));
}

function judgeWrite(context: OperationContext, entitySet: string, id: string, body: ColumnValues, isCreate: boolean): Reply {
  // RS-43 and RS-44 (F-022): a return reason takes no signed-in write, and an issue-interaction row no change.
  const closed = refuseClosedTable(entitySet, isCreate);
  if (closed) return closed;
  // RS-28a: a user token never writes the AI Suggestion log, whatever the role or the record.
  const logRefusal = refuseUserWriteOfLog(context.store, entitySet, id);
  if (logRefusal) return logRefusal;
  // RS-53, RS-55, RS-56 (F-045): a user's write to a watch table, and the columns the store sets from the caller.
  const existing = isCreate ? undefined : findVisibleRow(context, entitySet, id);
  const watch = judgeWatchWrite(context, entitySet, existing, body, isCreate);
  if (watch.refusal) return watch.refusal;
  if (isCreate) return createRecord(context, entitySet, id, watch.body);
  // RS-21 before the row is looked for: no user changes these rows, whether or not they can see one.
  const appendOnly = refuseUpdateOfAppendOnly(entitySet);
  if (appendOnly) return appendOnly;
  return existing ? changeRecord(context, existing, watch.body) : notFoundReply();
}

/** deleteRecord: kept because the real interface has it; CON-08 never calls it. Audited (FR-028). */
export function deleteRecord(context: OperationContext, entitySet: string, id: string): Reply {
  const closed = refuseClosedTable(entitySet, false);
  if (closed) return withRefusalEntry(context, entitySet, id, false, closed);
  const logRefusal = refuseUserWriteOfLog(context.store, entitySet, id);
  if (logRefusal) return logRefusal;
  const unprivileged = refuseDeleteByPrivilege(entitySet) ?? refuseWatchDelete(entitySet);
  if (unprivileged) return unprivileged;
  const row = findVisibleRow(context, entitySet, id);
  if (!row) return notFoundReply();
  const ownedRow = refuseOwnedDelete(entitySet);
  if (ownedRow) return ownedRow;
  const sentVersion = headerText(context.headers["if-match"]);
  if (sentVersion !== undefined && sentVersion !== etagOf(row)) return preconditionFailedReply("The version of the record has changed.");
  context.store.remove(row, context.userId);
  return { status: 204 };
}

/** associateRecords: links two records on a many-to-many relationship. */
export function associateRecords(context: OperationContext, entitySet: string, id: string, navigation: string, body: ColumnValues): Reply {
  if (!NAVIGATIONS.includes(navigation)) return notFoundReply();
  const row = findVisibleRow(context, entitySet, id);
  if (!row) return notFoundReply();
  const target = body["@odata.id"];
  if (typeof target !== "string" || !ASSOCIATION_TARGET.test(target)) return badRequestReply("@odata.id must name the record to associate.");
  context.store.associate(row, navigation, target);
  return { status: 204 };
}

/**
 * disassociateRecords (F-016 CR-F016-01 part D): takes one record off a many-to-many relationship. The related record is
 * named by `$id`, as Dataverse does. A pair that is not associated is 404, the same answer as a record the caller
 * may not see, so nothing is learned from it.
 */
export function disassociateRecords(context: OperationContext, entitySet: string, id: string, navigation: string, target: string | null): Reply {
  if (!NAVIGATIONS.includes(navigation)) return notFoundReply();
  const row = findVisibleRow(context, entitySet, id);
  if (!row) return notFoundReply();
  if (target === null || !ASSOCIATION_TARGET.test(target)) return badRequestReply("$id must name the record to disassociate.");
  return context.store.disassociate(row, navigation, target) ? { status: 204 } : notFoundReply();
}

/** The rows on one many-to-many relationship of one record that the caller may see (RS-09, RS-10, RS-20). */
function relatedRows(context: OperationContext, navigation: string, id: string): StoredRow[] {
  const targetSet = NAVIGATION_TARGET_SET[navigation];
  if (!targetSet) return [];
  return context.store.associatedIds(id, navigation).flatMap((targetId) => {
    const target = context.store.find(targetSet, targetId);
    return target && canSeeStoredRow(context, target) ? [target] : [];
  });
}

/**
 * listRelated (F-016 CR-F016-01 part D; F-021 CR-F021-01 part E): one page of the rows related to a record, such as an
 * interaction's topics or a commitment's consulted and informed people.
 */
export function listRelated(context: OperationContext, entitySet: string, id: string, navigation: string): Reply {
  if (context.faultMode === "bad_data") return malformedPage(context.store.malformedFixture());
  const targetSet = NAVIGATION_TARGET_SET[navigation];
  // Only the pairs of NAVIGATION_OWNER_SET are served; any other pair is not a route the contract declares.
  if (NAVIGATION_OWNER_SET[navigation] !== entitySet || !targetSet) return notFoundReply();
  try {
    const selected = selectedColumns(context, targetSet);
    const prefer = parsePrefer(headerText(context.headers.prefer));
    const owner = findVisibleRow(context, entitySet, id);
    if (!owner) return notFoundReply();
    const entries = relatedRows(context, navigation, owner.id).map((row) => shapeRow(row, selected, context));
    return pageReply(context, targetSet, entries, prefer);
  } catch (error) {
    if (error instanceof QueryError) return badRequestReply(error.message);
    throw error;
  }
}

// ----- the access log (F-006, RS-15) -----

/** Who called an access log route: the backend service identity, or a signed-in seeded user. */
export interface AccessLogCaller {
  store: RecordStore;
  isServiceIdentity: boolean;
  /** The id written as the entry's `createdby`: the service identity's own id. */
  writerId: string;
  origin: string;
  /** The signed-in seeded user's groups, so the list can find whether they hold compliance_reviewer (RS-15). */
  groupIds?: readonly string[];
}

// The only filter the count-only read accepts: one scope and one sensitivity, as CON-08's countFilterOf writes it.
const COUNT_FILTER = /^srih_scope eq '(network|retail-facing|hub-wide|network-and-retail-facing)' and srih_sensitivity eq '(general|sensitive|restricted)'$/;

/**
 * countRecordsByScope (F-006 RS-17): how many records of one table hold one scope and one level, as plain text, for
 * the impact preview. Only the backend service identity may ask; no row, column or id is returned, and archived
 * records are not counted (RS-12).
 */
export function countRecordsByScope(caller: AccessLogCaller, entitySet: string, filter: string | null): Reply {
  if (!caller.isServiceIdentity) return forbiddenReply("SRIH:RS-17:srih_scope Only the backend service identity counts records.");
  const cell = COUNT_FILTER.exec(filter ?? "");
  // F-034 CR-04: any other filter is read as a CountQuery (equality, In, `ne null`, date ranges), not as a scope cell.
  if (!cell && filter !== null && filter !== "") return countRecordsByQuery(caller, entitySet, filter);
  if (!cell) return badRequestReply("SRIH:RS-17:$filter The filter must name one scope and one sensitivity.");
  // RS-21 (F-018): owner-only rows are not counted; the service identity learns nothing about them.
  // RS-37 (F-035): party-only rows are not counted either.
  if (isOwnerOnlyTable(entitySet) || isPartyOnlyTable(entitySet)) return { status: 200, body: "0", headers: { "content-type": "text/plain" } };
  const [, scope, sensitivity] = cell;
  const count = caller.store.rowsOf(entitySet).filter((row) => {
    const access = accessOf(row);
    return row.columns.statecode !== ARCHIVED_STATE && access.scope === scope && access.sensitivity === sensitivity;
  }).length;
  return { status: 200, body: String(count), headers: { "content-type": "text/plain" } };
}

// The columns a count filter names: the word before a comparison, and `PropertyName='...'` of In.
const FILTER_COLUMN_NAMES = /([A-Za-z_][A-Za-z0-9_]*)\s+(?:eq|ne|gt|ge|lt|le)\b|PropertyName='([A-Za-z0-9_]+)'/g;
// A filter on a row's links, topics or place in a hierarchy needs rows the count does not read.
const FILTER_NOT_COUNTED = /\b(?:contains|any)\s*\(|\.(?:Above|Under)\b/;

/**
 * countRecordsByQuery (F-034 CR-04, RS-17 widened): how many rows of one table a CountQuery filter keeps, as plain text.
 * Only the backend service identity may ask. The filter reads columns of the table only: an unknown column, a function
 * on links or a hierarchy is refused. Archived rows are left out unless the filter names `statecode`. No row, column or id
 * is returned (BRU-09), and an owner-only table counts as 0 as it does for the scope count.
 */
function countRecordsByQuery(caller: AccessLogCaller, entitySet: string, filter: string): Reply {
  if (FILTER_NOT_COUNTED.test(filter)) return badRequestReply("SRIH:RS-17:$filter This filter is not one a count takes.");
  const declared = columnNamesOf(entitySet);
  const named = [...filter.matchAll(FILTER_COLUMN_NAMES)].map((match) => match[1] ?? match[2]);
  const unknown = named.find((column) => !declared.includes(column));
  if (unknown !== undefined || named.length === 0) return badRequestReply(`SRIH:RS-17:$filter Could not find a property named '${unknown ?? ""}'.`);
  let predicate: RowPredicate;
  try {
    predicate = parseFilter(filter);
  } catch (error) {
    if (error instanceof QueryError) return badRequestReply(`SRIH:RS-17:$filter ${error.message}`);
    throw error;
  }
  // F-034 T031: an owner-only table (capture items) is counted too. The usage report's whole-hub capture figures are numbers
  // only (FR-019, FR-020), and the service identity reads no row; only the scope-cell count above keeps its 0 (RS-21).
  const keepsArchived = /(?<![/\w])statecode/.test(filter);
  const count = caller.store.rowsOf(entitySet)
    .filter((row) => keepsArchived || row.columns.statecode !== ARCHIVED_STATE)
    .filter((row) => predicate(row.columns, { linksOf: () => [] })).length;
  return { status: 200, body: String(count), headers: { "content-type": "text/plain" } };
}

/**
 * createWeeklyActivity (F-034 RS-35): the backend service identity creates one usage mark under the id it chose. This is
 * the only record write the service identity may make. A repeat of the same id is 412, which the connector reads as
 * "already marked" (create only, constitution P6); no update and no delete exist for it.
 */
export function createWeeklyActivity(caller: AccessLogCaller, id: string, body: ColumnValues, headers: IncomingHttpHeaders): Reply {
  if (headerText(headers["if-none-match"]) !== "*") return forbiddenReply("SRIH:RS-35:srih_mark Usage marks are created only; nothing is changed or deleted.");
  if (caller.store.find(WEEKLY_ACTIVITY_ENTITY_SET, id)) return preconditionFailedReply("A mark with this id already exists.");
  const outcome = prepareReferenceCreate(WEEKLY_ACTIVITY_ENTITY_SET, body);
  if (outcome.refusal) return outcome.refusal;
  caller.store.insert(WEEKLY_ACTIVITY_ENTITY_SET, id, outcome.body, caller.writerId);
  return { status: 204, headers: { "OData-EntityId": `${caller.origin}${API_BASE}/${WEEKLY_ACTIVITY_ENTITY_SET}(${id})` } };
}

/** createAccessLogEntry: the service identity appends one entry under the id it sent (RS-15). */
export function createAccessLogEntry(caller: AccessLogCaller, body: ColumnValues): Reply {
  const refusal = refuseAccessLogWriter(caller.isServiceIdentity) ?? checkAccessLogCreate(body);
  if (refusal) return refusal;
  // A test may make the log unwritable (F-006 FR-017): the create is then refused as the real store would be when down.
  if (!caller.store.isWritable(ACCESS_LOG_ENTITY_SET)) return errorReply(503, ERROR_CODES.unavailable, "The access log could not be written.");
  const id = String(body.srih_accesslogentryid).toLowerCase();
  const row = caller.store.appendAccessLogEntry(id, body, caller.writerId);
  if (!row) return preconditionFailedReply("An entry with this id already exists.");
  return { status: 204, headers: { "OData-EntityId": `${caller.origin}${API_BASE}/${ACCESS_LOG_ENTITY_SET}(${id})` } };
}
