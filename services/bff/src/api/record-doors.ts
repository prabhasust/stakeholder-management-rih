// F-013's three read doors (FR-008 to FR-013, FR-017, FR-019, FR-020, FR-032; contracts/records-bff.openapi.yaml):
//   GET  /api/v1/records/{table}          listRecords   one page of a table
//   GET  /api/v1/records/{table}/{id}     getRecord     one record by id
//   POST /api/v1/records/{table}/search   searchRecords a keyword search inside one table
//
// Each door does three things, in this order:
//   1 checks every input against its limit and refuses with 400 naming the parameter, before the store is asked;
//   2 calls F-006's read operation (access-reads.ts), which takes the role step, reads the store as the signed-in user,
//     checks every row again, masks hidden fields and writes the access-log entry, failing closed (FR-032, RDC-13).
//     No logging is done here: there is one logging path, F-006's;
//   3 turns each row into a RecordView with only the fields asked for, the masked fields named, and the actions F-006
//     allows on that record now (FR-017). The scope is read for the decision and never returned (FS 9.6).
//
// A removed (soft-deleted or archived) interaction is missing on these doors too, and its source link is never returned
// (F-016 FR-035, FR-023). Search needs no step of its own: the record store's search finds no archived record.
import { decideAction, type Action } from "../../../../packages/access-model";
import type { ListQuery, RecordFields } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { isFilterValueAccepted, vendorColumnOf } from "../../../../connectors/record-store/mapping";
import { TABLE_FIELDS, type TableName } from "../../../../packages/canonical-model/types";
import { listRecords as readList, readOne, rememberDraftOwners, searchRecords as readSearch } from "../access/access-reads";
import { loggedAsOneRead } from "../access/access-logging-steps";
import { checkedLens, LENS_RECORD_TABLES, MOST_LENS_PAGES, pageAfter, readPages, recordsMatchingLens } from "../role-lens/lens-records";
import { createAccessRequest, userAccess, type AccessRequest } from "../access/access-request";
import type { AccessSettingsReader } from "../access/access-settings-reader";
import { factFieldsOf, factsOf, hiddenFieldsOf, opinionFieldsOf } from "../access/record-facts";
import type { VerifiedClaims } from "../auth/token-verifier";
import { isRemoved } from "../interactions/interaction-view";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import { WHO_CAN_SEE_FALLBACK } from "../config/environment-profile";
import { recordDoorFieldsOf, type RecordDoorFields, type SortOrder } from "../records/record-door-fields";
import { buildTrustFacts, trustFieldsOf, type TrustFacts, type WhoCanSeeResolver } from "../records/trust-facts";
import { showVisibleOrganisations } from "../records/record-door-organisations";
import { referenceNamesFor, type ReferenceNames } from "../records/reference-names";
import type { BackendAccessServices } from "./me-access-route";
import { issueCursor, nextSearchCursor, readCursor, readSearchCursor, type BoundQuery, type CursorKey } from "./record-cursor";
import { problemOfFailure, type DoorProblem } from "./record-door-problems";

/** What every door needs from the server: F-006's services, the cursor key, the settings reader and the diagnostics. */
export interface RecordDoorServices {
  access: BackendAccessServices;
  /** Undefined when no key is configured (a hosted backend without one): every door then answers 503 (fail closed). */
  cursorKey: CursorKey | undefined;
  settingsReader: AccessSettingsReader;
  diagnostics: AccessDiagnostics;
  /** The words for who can see a record (F-050 FR-017). Without it every record gets the fixed fallback phrase. */
  whoCanSee?: WhoCanSeeResolver;
}

/** One door call, as the server parsed it after its own steps (request id, rate limit, token checks). */
export interface RecordDoorCall {
  claims: VerifiedClaims;
  requestId: string;
  table: string;
  /** getRecord only. */
  id?: string;
  /** listRecords and getRecord only. */
  query: URLSearchParams;
  /** searchRecords only: the parsed JSON body. */
  body?: unknown;
}

/** One record as the doors return it (contract schema RecordView). */
export interface RecordView {
  id: string;
  table: string;
  version: string;
  displayName: string | null;
  state: "active" | "archived";
  sensitivity: string;
  fields: Record<string, string | number | boolean | null>;
  maskedFields: string[];
  allowedActions: Action[];
  /** What the trust strip shows (F-050 CR-F050-02). */
  trust: TrustFacts;
  /** F-034 CR-15: the current name of a code or lookup the asked-for, unmasked fields hold; left out when there is none. */
  referenceNames?: ReferenceNames;
}

export type RecordDoorOutcome = { kind: "ok"; body: unknown } | { kind: "problem"; problem: DoorProblem };

// ----- input limits (contract; RDC-03) -----

const NAME = /^[a-zA-Z][a-zA-Z0-9]{0,59}$/;
const TABLE = /^[a-z][a-z-]{0,39}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CURSOR = /^[A-Za-z0-9_-]{1,2048}$/;
const MAX_FIELDS = 30;
const MAX_FILTERS = 5;
const MAX_FILTER_VALUE = 100;
const MAX_KEYWORD = 100;
const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 25;
const PAGE_SIZE_SETTING = "records.listPageSize";
/** The most hits one store search page gives. */
const STORE_SEARCH_PAGE = 100;
/**
 * Fields a door never returns: the scope is read for the decision only (FS 9.6), and the owning team tells it. The
 * interaction's `removal` (F-016 CR-F016-04) is read only by F-016's own removed list; a record page never asks for it.
 * Its `sourceLink` stays in the backend: "View source" opens the original as the user (F-016 FR-023).
 */
const NEVER_RETURNED = ["scope", "owningTeam", "removal", "sourceLink"];
/** The actions a record page may offer (F-006 Action, less `create`, which is not an action on a record). */
const RECORD_ACTIONS: readonly Action[] = ["view", "edit", "approve", "export", "delete"];

const refused = (field: string): RecordDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const failedWith = (problem: DoorProblem): RecordDoorOutcome => ({ kind: "problem", problem });

interface Checked<T> { value?: T; refusal?: RecordDoorOutcome }

/** The table, when the doors offer it. */
function checkedTable(table: string): Checked<{ table: TableName; door: RecordDoorFields }> {
  const door = TABLE.test(table) ? recordDoorFieldsOf(table) : undefined;
  return door ? { value: { table: table as TableName, door } } : { refusal: refused("table") };
}

/** The fields asked for: 1 to 30 distinct names the table has and a door may return. */
function checkedFields(table: TableName, names: unknown): Checked<string[]> {
  if (!Array.isArray(names) || names.length < 1 || names.length > MAX_FIELDS) return { refusal: refused("fields") };
  const known = TABLE_FIELDS[table] ?? [];
  const valid = names.every((name) => typeof name === "string" && NAME.test(name) && known.includes(name)
    && vendorColumnOf(table, name) !== undefined && !NEVER_RETURNED.includes(name));
  if (!valid || new Set(names).size !== names.length) return { refusal: refused("fields") };
  return { value: names as string[] };
}

function checkedPageSize(text: unknown): Checked<number | undefined> {
  if (text === undefined) return { value: undefined };
  const size = typeof text === "string" && /^\d{1,3}$/.test(text) ? Number(text) : text;
  if (typeof size !== "number" || !Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) return { refusal: refused("pageSize") };
  return { value: size };
}

function checkedCursor(cursor: unknown): Checked<string | undefined> {
  if (cursor === undefined) return { value: undefined };
  return typeof cursor === "string" && CURSOR.test(cursor) ? { value: cursor } : { refusal: refused("cursor") };
}

/** A query parameter sent at most once; undefined when absent. Sent twice, it is refused. */
function single(query: URLSearchParams, name: string): Checked<string | undefined> {
  const values = query.getAll(name);
  return values.length > 1 ? { refusal: refused(name) } : { value: values[0] };
}

interface ListInput {
  fields: string[];
  where: Record<string, string>;
  sort: { field: string; order: SortOrder };
  includeArchived: boolean;
  pageSize: number | undefined;
  cursor: string | undefined;
  /** The role lens as sent (F-015): the role ids of the two groups, whichever were sent; empty is "All contexts". */
  lens: Record<string, string>;
}

const FILTER_PARAMETER = /^filter\[([^\]]*)\]$/;
const LENS_PARAMETERS = ["internalRole", "externalRole"] as const;
const LIST_PARAMETERS = ["fields", "sort", "order", "includeArchived", "pageSize", "cursor", ...LENS_PARAMETERS];

/** The list request's parameters, each within its limit; the first one outside names itself. */
function checkedListInput(table: TableName, door: RecordDoorFields, query: URLSearchParams): Checked<ListInput> {
  const where: Record<string, string> = {};
  for (const [name, value] of query) {
    const filtered = FILTER_PARAMETER.exec(name)?.[1];
    if (filtered === undefined) {
      if (!LIST_PARAMETERS.includes(name)) return { refusal: refused(name.slice(0, 60)) };
      continue;
    }
    if (!NAME.test(filtered) || !door.filterable.includes(filtered) || Object.hasOwn(where, filtered)) return { refusal: refused("filter") };
    if (value.length < 1 || value.length > MAX_FILTER_VALUE) return { refusal: refused("filter") };
    // A lookup takes only an id and a choice only a declared key, so no value reaches the store as query syntax (B3).
    if (!isFilterValueAccepted(table, filtered, value)) return { refusal: refused("filter") };
    where[filtered] = value;
  }
  if (Object.keys(where).length > MAX_FILTERS) return { refusal: refused("filter") };
  const [fieldsText, sort, order, archived, pageSizeText, cursorText, internalRole, externalRole] = LIST_PARAMETERS.map((name) => single(query, name));
  const first = [fieldsText, sort, order, archived, pageSizeText, cursorText, internalRole, externalRole].find((checked) => checked.refusal);
  if (first) return { refusal: first.refusal };
  // A lens names role ids; whether they are roles of the right side is checked against the role list, with the lens door's reads.
  const lens: Record<string, string> = {};
  for (const [name, one] of [["internalRole", internalRole], ["externalRole", externalRole]] as const) {
    if (one.value === undefined) continue;
    if (!UUID.test(one.value)) return { refusal: refused(name) };
    lens[name] = one.value.toLowerCase();
  }
  // The lens is for the six record types only (FR-004); any other table is 400 naming the parameter sent.
  if (Object.keys(lens).length > 0 && !LENS_RECORD_TABLES.includes(table)) return { refusal: refused(Object.keys(lens)[0]) };
  if (fieldsText.value === undefined) return { refusal: refused("fields") };
  const fields = checkedFields(table, fieldsText.value.split(","));
  if (fields.refusal) return fields as Checked<never>;
  if (sort.value !== undefined && (!NAME.test(sort.value) || !door.sortable.includes(sort.value))) return { refusal: refused("sort") };
  if (order.value !== undefined && order.value !== "asc" && order.value !== "desc") return { refusal: refused("order") };
  if (archived.value !== undefined && archived.value !== "true" && archived.value !== "false") return { refusal: refused("includeArchived") };
  const pageSize = checkedPageSize(pageSizeText.value);
  if (pageSize.refusal) return pageSize as Checked<never>;
  const cursor = checkedCursor(cursorText.value);
  if (cursor.refusal) return cursor as Checked<never>;
  return {
    value: {
      fields: fields.value as string[], where,
      // No sort named: the table's default order. An order with no sort applies to the default field.
      sort: sort.value === undefined
        ? { field: door.defaultSort.field, order: (order.value as SortOrder | undefined) ?? door.defaultSort.order }
        : { field: sort.value, order: (order.value as SortOrder | undefined) ?? "asc" },
      includeArchived: archived.value === "true",
      pageSize: pageSize.value,
      cursor: cursor.value,
      lens,
    },
  };
}

// ----- the request as the signed-in user (F-006) -----

/** F-006's access request for one door call, and the store failure of its latest settings read, if it had one. */
interface DoorRequest {
  request: AccessRequest;
  settingsStoreFailure(): ConnectorFailureResult | undefined;
}

/**
 * F-006's access request for this caller; undefined when the caller has no store token (fail closed, 503).
 *
 * The settings read is watched. When the store fails during it, F-006 rightly gives the user no access (AM-10, fail
 * closed) and refuses the read; but the caller is then told what really happened (the store is down, slow or busy:
 * 503 or 429), not that they lack access (research R-10).
 */
function accessRequestOf(services: RecordDoorServices, call: RecordDoorCall): DoorRequest | undefined {
  const token = services.access.storeTokenFor(call.claims);
  if (token === undefined) return undefined;
  let storeFailure: ConnectorFailureResult | undefined;
  const settingsReader: AccessSettingsReader = {
    read(store) {
      storeFailure = undefined;
      return services.settingsReader.read({
        listRecords: async (...rest) => {
          const listed = await store.listRecords(...rest);
          if (listed.status === "failure") storeFailure = listed;
          return listed;
        },
      });
    },
  };
  const request = createAccessRequest(
    { ...services.access, settingsReader, diagnostics: services.diagnostics },
    { objectId: call.claims.oid, tokenGroups: call.claims.groups, requestId: call.requestId, signedInUser: { reference: call.claims.oid, token } },
  );
  return { request, settingsStoreFailure: () => storeFailure };
}

/** The problem for a failed F-006 read: the settings read's store failure when there was one, else the read's own. */
function problemOf(door: DoorRequest, failure: ConnectorFailureResult, shape: "one" | "many"): RecordDoorOutcome {
  return failedWith(problemOfFailure(door.settingsStoreFailure() ?? failure, shape));
}

/**
 * The page size: the request's, or the `records.listPageSize` setting row read as the user, or 25 when the row is
 * missing or not a whole number from 1 to 100 (a display default, not an access rule; data-model section 6).
 */
async function pageSizeOf(request: AccessRequest, asked: number | undefined): Promise<number> {
  if (asked !== undefined) return asked;
  const read = await request.store.listRecords("setting", { where: { key: PAGE_SIZE_SETTING }, fields: ["key", "value"], pageSize: 1 });
  const text = read.status === "success" ? read.value.records[0]?.value : undefined;
  const size = typeof text === "string" && /^\d{1,3}$/.test(text) ? Number(text) : NaN;
  return size >= 1 && size <= MAX_PAGE_SIZE ? size : DEFAULT_PAGE_SIZE;
}

/** What the store is asked for: the fields asked, the name, state and sensitivity, and the facts a decision reads. */
function storeFieldsOf(table: TableName, door: RecordDoorFields, asked: readonly string[]): string[] {
  return [...new Set([...asked, door.nameField, "state", "sensitivity", ...factFieldsOf(table), ...trustFieldsOf(table)])];
}

/** A field value as the contract allows it: text, number, true or false, or null. */
function valueOf(value: unknown): string | number | boolean | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  return JSON.stringify(value);
}

/** One row as the caller may see it: only the fields asked, hidden ones null and named, and the allowed actions. */
function viewOf(whoCanSee: WhoCanSeeResolver, request: AccessRequest, table: TableName, door: RecordDoorFields, row: RecordFields & { id: string }, asked: readonly string[]): RecordView {
  const user = request.user;
  const hidden = user ? hiddenFieldsOf(user, table) : [];
  const fields: RecordView["fields"] = {};
  for (const field of asked) fields[field] = hidden.includes(field) ? null : valueOf(row[field]);
  const maskedFields = asked.filter((field) => hidden.includes(field));
  const nameHidden = hidden.includes(door.nameField);
  if (nameHidden) maskedFields.push("displayName");
  const facts = factsOf(table, row);
  return {
    id: row.id,
    table,
    version: String(row.version ?? ""),
    displayName: nameHidden || typeof row[door.nameField] !== "string" ? null : String(row[door.nameField]),
    state: row.state === "archived" ? "archived" : "active",
    sensitivity: String(row.sensitivity ?? ""),
    fields,
    maskedFields,
    allowedActions: user ? RECORD_ACTIONS.filter((action) => decideAction(user, action, facts).allowed) : [],
    trust: buildTrustFacts(row, whoCanSee),
  };
}

/**
 * F-034 CR-15 (D-15): puts `referenceNames` on the views of an interaction or an issue, for the code fields asked for and not
 * masked. A failed reference read leaves the property out; the record is still returned (reference-names.ts).
 */
async function addReferenceNames(request: AccessRequest, table: TableName, rows: readonly RecordFields[], views: RecordView[], asked: readonly string[]): Promise<void> {
  if (views.length === 0) return;
  // The masked fields are the same for every row of one table and user.
  const names = await referenceNamesFor(request.store, table, rows, asked, views[0].maskedFields);
  names.forEach((entry, index) => { if (entry !== undefined) views[index].referenceNames = entry; });
}

/** The resolver this server was given, or the one that always gives the fallback words. */
const whoCanSeeOf = (services: RecordDoorServices): WhoCanSeeResolver => services.whoCanSee ?? (() => WHO_CAN_SEE_FALLBACK);

/** Each record once, in the order the store gave them: a store that repeats a row is not believed twice (CF-14). */
function onceEach<Row extends { id: string }>(rows: readonly Row[]): Row[] {
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(row.id) && seen.add(row.id) !== undefined);
}

const unavailable = failedWith({ kind: "unavailable" });

// ----- the three doors -----

/** GET /api/v1/records/{table}: one page of the records the caller may see. */
export async function listRecordsDoor(services: RecordDoorServices, call: RecordDoorCall): Promise<RecordDoorOutcome> {
  const table = checkedTable(call.table);
  if (table.refusal) return table.refusal;
  const { table: name, door } = table.value!;
  const input = checkedListInput(name, door, call.query);
  if (input.refusal) return input.refusal;
  const asked = input.value!;
  const doorRequest = accessRequestOf(services, call);
  if (!doorRequest || !services.cursorKey) return unavailable;
  const { request } = doorRequest;

  // A sort on a field hidden from the caller would tell its values by the order, so it is refused here, before the
  // store is asked (threat T-06). The store refuses it too (CR-F013-01). A filter on one is refused by F-006.
  if (call.query.has("sort")) {
    const user = await userAccess(request);
    const storeFailure = doorRequest.settingsStoreFailure();
    if (storeFailure) return problemOf(doorRequest, storeFailure, "many");
    if (hiddenFieldsOf(user, name).includes(asked.sort.field)) return refused(asked.sort.field);
  }
  const pageSize = await pageSizeOf(request, asked.pageSize);
  if (Object.keys(asked.lens).length > 0) return listWithLens(services, call, doorRequest, name, door, asked, pageSize);
  const bound: BoundQuery = {
    door: "list", table: name, fields: asked.fields, where: asked.where, sort: asked.sort.field, order: asked.sort.order,
    includeArchived: asked.includeArchived, pageSize,
  };
  const storeCursor = asked.cursor === undefined ? undefined : readCursor(services.cursorKey, asked.cursor, bound);
  if (asked.cursor !== undefined && storeCursor === undefined) return refused("cursor");

  // Every archived interaction is a removed one, which only F-016's own removed list shows (F-016 FR-035).
  const includeArchived = name === "interaction" ? false : asked.includeArchived;
  const query: ListQuery = {
    where: asked.where, fields: storeFieldsOf(name, door, asked.fields), includeArchived,
    pageSize, cursor: storeCursor, orderBy: { field: asked.sort.field, direction: asked.sort.order },
  };
  const listed = await readList(request, name, query);
  if (listed.status === "failure") return problemOf(doorRequest, listed, "many");
  const rows = onceEach(listed.value.records);
  const records = rows.map((row) => viewOf(whoCanSeeOf(services), request, name, door, row, asked.fields));
  await addReferenceNames(request, name, rows, records, asked.fields);
  const shown = await showVisibleOrganisations(services, call.claims, call.requestId, name, records);
  if (!shown.ok) return problemOf(doorRequest, shown.failure, "many");
  const nextCursor = listed.value.nextCursor === undefined ? undefined : issueCursor(services.cursorKey, listed.value.nextCursor, bound);
  return { kind: "ok", body: { records, pageSize, ...(nextCursor === undefined ? {} : { nextCursor }) } };
}

// ----- the role lens (F-015 CR-F015-02 A; research R-06) -----

/** What the store is asked for while a list is only being matched: the name, state, level and facts, never the fields asked. */
function matchFieldsOf(table: TableName, door: RecordDoorFields): string[] {
  // F-006's second check on an interaction's links reads its draft owner, so the status and owner are always read.
  return [...new Set([...storeFieldsOf(table, door, []), ...(table === "interaction" ? ["status", "responsiblePerson"] : [])])];
}

/** What a lens list or search gives the screen: the rows and, only when it is false, that the list may be short (W-15). */
function lensBody(records: RecordView[], pageSize: number, nextCursor: string | undefined, complete: boolean, count?: number) {
  return {
    records, ...(count === undefined ? {} : { count }), pageSize,
    ...(nextCursor === undefined ? {} : { nextCursor }), ...(complete ? {} : { lensComplete: false }),
  };
}

/**
 * GET /api/v1/records/{table}?internalRole=&externalRole=: the list as it is without a lens, kept to the records that match
 * the lens (I-LENS-1), then cut into a page. The rows are matched on their ids and facts only; the fields asked are read for
 * the page shown (so no opinion field of a row that is not shown is read or logged). The cursor holds the id of the last row
 * shown and is bound to the query and the lens. The whole call is one read in the access log.
 */
async function listWithLens(
  services: RecordDoorServices, call: RecordDoorCall, doorRequest: DoorRequest, name: TableName, door: RecordDoorFields, asked: ListInput, pageSize: number,
): Promise<RecordDoorOutcome> {
  const { request } = doorRequest;
  const cursorKey = services.cursorKey!;
  const outcome = await loggedAsOneRead(request, "listRecords", async (): Promise<RecordDoorOutcome> => {
    const checked = await checkedLens(request, asked.lens);
    if (!checked.ok) return problemOf(doorRequest, checked.failure, "many");
    if (!checked.value.ok) return refused(checked.value.field);
    const lens = checked.value.lens;
    const bound: BoundQuery = {
      door: "list-lens", table: name, fields: asked.fields, where: asked.where, sort: asked.sort.field, order: asked.sort.order,
      includeArchived: asked.includeArchived, pageSize, internalRole: lens.internalRole, externalRole: lens.externalRole,
    };
    const afterId = asked.cursor === undefined ? undefined : readCursor(cursorKey, asked.cursor, bound);
    if (asked.cursor !== undefined && afterId === undefined) return refused("cursor");

    // Every archived interaction is a removed one, which only F-016's own removed list shows (F-016 FR-035).
    const includeArchived = name === "interaction" ? false : asked.includeArchived;
    const listed = await readPages(request, name, { where: asked.where, fields: matchFieldsOf(name, door), includeArchived, orderBy: { field: asked.sort.field, direction: asked.sort.order } }, MOST_LENS_PAGES);
    if (!listed.ok) return problemOf(doorRequest, listed.failure, "many");
    const rows = onceEach(listed.value.rows);
    if (name === "interaction") rememberDraftOwners(request, rows.map((row) => ({ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson })));
    const match = await recordsMatchingLens(request, lens);
    if (!match.ok) return problemOf(doorRequest, match.failure, "many");
    const kept = match.value.ids === null ? rows : rows.filter((row) => match.value.ids!.has(row.id.toLowerCase()));
    const page = pageAfter(kept, afterId, pageSize);
    if (page === "unknownCursor") return refused("cursor");

    // The fields asked are read for the page shown only, and the page keeps the order the list gave.
    const shownRows: Array<RecordFields & { id: string }> = [];
    if (page.rows.length > 0) {
      const read = await readPages(request, name, { whereIn: { field: "id", values: page.rows.map((row) => row.id) }, fields: storeFieldsOf(name, door, asked.fields), includeArchived }, 1);
      if (!read.ok) return problemOf(doorRequest, read.failure, "many");
      const byId = new Map(read.value.rows.map((row) => [row.id, row]));
      for (const row of page.rows) if (byId.has(row.id)) shownRows.push(byId.get(row.id)!);
    }
    const records = shownRows.map((row) => viewOf(whoCanSeeOf(services), request, name, door, row, asked.fields));
    const shown = await showVisibleOrganisations(services, call.claims, call.requestId, name, records);
    if (!shown.ok) return problemOf(doorRequest, shown.failure, "many");
    const nextCursor = page.more && page.lastId !== undefined ? issueCursor(cursorKey, page.lastId, bound) : undefined;
    return { kind: "ok", body: lensBody(records, pageSize, nextCursor, listed.value.complete && match.value.complete) };
  }, (reply) => reply.kind === "ok");
  return "kind" in outcome ? outcome : failedWith({ kind: "log_unavailable" });
}

/** The search body's `lens`: an object of at most the two role ids, on one of the six record types, else 400 naming `lens`. */
function checkedSearchLens(sent: unknown, table: TableName): Checked<Record<string, string> | undefined> {
  if (sent === undefined) return { value: undefined };
  if (sent === null || typeof sent !== "object" || Array.isArray(sent) || !LENS_RECORD_TABLES.includes(table)) return { refusal: refused("lens") };
  const lens: Record<string, string> = {};
  for (const [name, value] of Object.entries(sent)) {
    if (name !== "internalRole" && name !== "externalRole") return { refusal: refused("lens") };
    if (typeof value !== "string" || !UUID.test(value)) return { refusal: refused(`lens.${name}`) };
    lens[name] = value.toLowerCase();
  }
  return { value: lens };
}

interface LensSearch {
  name: TableName; door: RecordDoorFields; keyword: string; fields: string[]; pageSize: number; cursor: string | undefined; lens: Record<string, string>;
}

/**
 * POST /api/v1/records/{table}/search with a lens: the store's search matches, kept to the records that match the lens, then cut
 * into a page after the one the cursor names. The search is run again for each page, as the store's order is its own.
 * `lensComplete` is false when the search read 50 pages and had more, or when it stopped because F-006 dropped a hit it could
 * not show (that page's cursor is left out, so the rest of the matches cannot be followed; W2).
 */
async function searchWithLens(services: RecordDoorServices, call: RecordDoorCall, doorRequest: DoorRequest, input: LensSearch): Promise<RecordDoorOutcome> {
  const { request } = doorRequest;
  const { name, door, keyword, fields, pageSize } = input;
  const cursorKey = services.cursorKey!;
  const outcome = await loggedAsOneRead(request, "searchRecords", async (): Promise<RecordDoorOutcome> => {
    const checked = await checkedLens(request, input.lens);
    if (!checked.ok) return problemOf(doorRequest, checked.failure, "many");
    if (!checked.value.ok) return refused(`lens.${checked.value.field}`);
    const lens = checked.value.lens;
    // The keyword is bound into the cursor's signature but never written into the cursor (R-09).
    const bound: BoundQuery = { door: "search-lens", table: name, fields, keyword, pageSize, internalRole: lens.internalRole, externalRole: lens.externalRole };
    const afterId = input.cursor === undefined ? undefined : readCursor(cursorKey, input.cursor, bound);
    if (input.cursor !== undefined && afterId === undefined) return refused("cursor");

    const hits: Array<RecordFields & { id: string }> = [];
    let storeCursor: string | undefined;
    let searchComplete = true;
    for (let page = 0; ; page += 1) {
      if (page === MOST_LENS_PAGES) { searchComplete = false; break; }
      const found = await readSearch(request, keyword, { tables: [name], fields: [...new Set([...storeFieldsOf(name, door, fields), ...(name === "interaction" ? ["status", "responsiblePerson"] : [])])], top: STORE_SEARCH_PAGE, cursor: storeCursor });
      if (found.status === "failure") return problemOf(doorRequest, found, "many");
      hits.push(...found.value.hits.filter((hit) => hit.table === name).map((hit) => ({ ...(hit.fields ?? {}), id: hit.id })));
      if (found.value.droppedAHit) { searchComplete = false; break; }
      storeCursor = found.value.nextCursor;
      if (storeCursor === undefined) break;
    }
    const rows = onceEach(hits);
    if (name === "interaction") rememberDraftOwners(request, rows.map((row) => ({ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson })));
    const match = await recordsMatchingLens(request, lens);
    if (!match.ok) return problemOf(doorRequest, match.failure, "many");
    const kept = rows.filter((row) => match.value.ids!.has(row.id.toLowerCase()));
    const page = pageAfter(kept, afterId, pageSize);
    if (page === "unknownCursor") return refused("cursor");
    const records = page.rows.map((row) => viewOf(whoCanSeeOf(services), request, name, door, row, fields));
    const shown = await showVisibleOrganisations(services, call.claims, call.requestId, name, records);
    if (!shown.ok) return problemOf(doorRequest, shown.failure, "many");
    const nextCursor = page.more && page.lastId !== undefined ? issueCursor(cursorKey, page.lastId, bound) : undefined;
    return { kind: "ok", body: lensBody(records, pageSize, nextCursor, searchComplete && match.value.complete, records.length) };
  }, (reply) => reply.kind === "ok");
  return "kind" in outcome ? outcome : failedWith({ kind: "log_unavailable" });
}

/** GET /api/v1/records/{table}/{id}: one record; a record the caller may not see is the same 404 as a missing one. */
export async function getRecordDoor(services: RecordDoorServices, call: RecordDoorCall): Promise<RecordDoorOutcome> {
  const table = checkedTable(call.table);
  if (table.refusal) return table.refusal;
  const { table: name, door } = table.value!;
  if (call.id === undefined || !UUID.test(call.id)) return refused("id");
  for (const parameter of call.query.keys()) if (parameter !== "fields") return refused(parameter.slice(0, 60));
  const fieldsText = single(call.query, "fields");
  if (fieldsText.refusal) return fieldsText.refusal;
  if (fieldsText.value === undefined) return refused("fields");
  const fields = checkedFields(name, fieldsText.value.split(","));
  if (fields.refusal) return fields.refusal;
  const doorRequest = accessRequestOf(services, call);
  if (!doorRequest) return unavailable;
  const { request } = doorRequest;

  const read = await readOne(request, name, call.id, storeFieldsOf(name, door, fields.value!));
  if (read.status === "failure") return problemOf(doorRequest, read, "one");
  if (name === "interaction" && isRemoved(read.value)) return failedWith({ kind: "not_found" });
  const view = viewOf(whoCanSeeOf(services), request, name, door, read.value, fields.value!);
  await addReferenceNames(request, name, [read.value], [view], fields.value!);
  const shown = await showVisibleOrganisations(services, call.claims, call.requestId, name, [view]);
  if (!shown.ok) return problemOf(doorRequest, shown.failure, "one");
  return { kind: "ok", body: view };
}

/** POST /api/v1/records/{table}/search: a keyword search inside one table; only hits the caller may see, counted. */
export async function searchRecordsDoor(services: RecordDoorServices, call: RecordDoorCall): Promise<RecordDoorOutcome> {
  const table = checkedTable(call.table);
  if (table.refusal) return table.refusal;
  const { table: name, door } = table.value!;
  const body = call.body;
  if (body === null || typeof body !== "object" || Array.isArray(body)) return refused("body");
  const allowed = ["keyword", "fields", "pageSize", "cursor", "lens"];
  const unknown = Object.keys(body).find((property) => !allowed.includes(property));
  if (unknown !== undefined) return refused(unknown.slice(0, 60));
  const { keyword, fields: askedFields, pageSize: askedSize, cursor: askedCursor, lens: askedLens } = body as Record<string, unknown>;
  const lens = checkedSearchLens(askedLens, name);
  if (lens.refusal) return lens.refusal;
  if (typeof keyword !== "string" || keyword.length < 1 || keyword.length > MAX_KEYWORD) return refused("keyword");
  const fields = checkedFields(name, askedFields);
  if (fields.refusal) return fields.refusal;
  // F-006's search logs no opinion-field read (a hit carries only its facts), so search never returns one; a screen
  // opens the record through getRecord, which logs it (FR-032, DC-08; PR feedback 1 B4, CR-F013-05).
  const opinionFields = opinionFieldsOf(name);
  if (fields.value!.some((field) => opinionFields.includes(field))) return refused("fields");
  if (askedSize !== undefined && typeof askedSize !== "number") return refused("pageSize");
  const size = checkedPageSize(askedSize);
  if (size.refusal) return size.refusal;
  const cursor = checkedCursor(askedCursor);
  if (cursor.refusal) return cursor.refusal;
  const doorRequest = accessRequestOf(services, call);
  if (!doorRequest || !services.cursorKey) return unavailable;
  const { request } = doorRequest;

  const pageSize = await pageSizeOf(request, size.value);
  if (lens.value !== undefined && Object.keys(lens.value).length > 0) {
    return searchWithLens(services, call, doorRequest, { name, door, keyword, fields: fields.value!, pageSize, cursor: cursor.value, lens: lens.value });
  }
  // The keyword is bound into the cursor's signature but never written into the cursor (R-09).
  const bound: BoundQuery = { door: "search", table: name, fields: fields.value, keyword, pageSize };
  const skip = cursor.value === undefined ? undefined : readSearchCursor(services.cursorKey, cursor.value, bound);
  if (cursor.value !== undefined && skip === undefined) return refused("cursor");

  // The store's search cannot return a row version (F-005), so a hit's `version` is empty. A screen opens the record
  // through getRecord, which reads it again with its version, before anything is changed (ASSUMPTION A-T019-1).
  const found = await readSearch(request, keyword, { tables: [name], fields: storeFieldsOf(name, door, fields.value!), top: pageSize, cursor: skip });
  if (found.status === "failure") return problemOf(doorRequest, found, "many");
  const hits = onceEach(found.value.hits.filter((hit) => hit.table === name));
  const records = hits.map((hit) => viewOf(whoCanSeeOf(services), request, name, door, { ...(hit.fields ?? {}), id: hit.id }, fields.value!));
  const shown = await showVisibleOrganisations(services, call.claims, call.requestId, name, records);
  if (!shown.ok) return problemOf(doorRequest, shown.failure, "many");
  // F-006 leaves the store's cursor out when this page dropped a hidden hit, so "more follow" never hints at one.
  const nextCursor = nextSearchCursor(services.cursorKey, found.value.nextCursor, bound);
  return { kind: "ok", body: { records, count: records.length, pageSize, ...(nextCursor === undefined ? {} : { nextCursor }) } };
}
