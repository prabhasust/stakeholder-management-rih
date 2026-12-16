// F-022 T037 (FR-011, FR-012, FR-014, FR-018, FR-019, FR-023, FR-036, FR-037; contracts/issues-positions-bff.openapi.yaml): which request is
// which position operation, and the three read doors (listPositions, searchPositions, getPosition). The write doors are in
// position-write-doors.ts and position-version-doors.ts and are listed with these in position-door-registry.ts; an operation with no door
// there answers 501, so a half-built feature serves nothing by accident.
// Every read goes through F-006's decide, read and log steps as the signed-in user (reader.ts), so a position, version or link the viewer
// may not open is neither listed, counted nor named, and answers 404 as a missing id does (FR-019).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import {
  cardOf, matchingPositions, positionViewOf, POSITION_FIELDS, readLibrary, VERSION_FIELDS, visibleIssuesOf, type LibraryEntry, type PositionFilters,
} from "../positions/position-views";
import { issueCursor, readCursor, type BoundQuery, type CursorKey } from "./record-cursor";
import {
  checkedQuery, notFound, ok, problemOfRead, readerOf, refused, unavailable, UUID,
  type PositionDoorCall, type PositionDoorOutcome, type PositionDoorServices, type PositionOperation, type PositionRoute,
} from "./position-door-call";
import type { RegisterReader } from "../register/register-reads";

export const BASE = "/api/v1/positions";
const SEGMENT = "([^/]+)";

/** Method, path under the base and operation. The fixed paths come before `{id}`. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: PositionOperation; names: Array<"id" | "versionId"> }> = [
  { method: "GET", pattern: /^$/, operation: "listPositions", names: [] },
  { method: "POST", pattern: /^$/, operation: "createPosition", names: [] },
  { method: "POST", pattern: /^\/search$/, operation: "searchPositions", names: [] },
  { method: "GET", pattern: new RegExp(`^/${SEGMENT}$`), operation: "getPosition", names: ["id"] },
  { method: "PATCH", pattern: new RegExp(`^/${SEGMENT}$`), operation: "updatePosition", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/links$`), operation: "linkPersonToPosition", names: ["id"] },
  { method: "PUT", pattern: new RegExp(`^/${SEGMENT}/approver$`), operation: "namePositionApprover", names: ["id"] },
  { method: "GET", pattern: new RegExp(`^/${SEGMENT}/eligible-approvers$`), operation: "listEligibleApprovers", names: ["id"] },
  { method: "PUT", pattern: new RegExp(`^/${SEGMENT}/owner$`), operation: "changePositionOwner", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/retire$`), operation: "retirePosition", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/discard-open-draft$`), operation: "discardOpenDraftUnseen", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/versions$`), operation: "createPositionVersion", names: ["id"] },
  { method: "PATCH", pattern: new RegExp(`^/${SEGMENT}/versions/${SEGMENT}$`), operation: "updatePositionVersion", names: ["id", "versionId"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/versions/${SEGMENT}/submit$`), operation: "submitPositionVersion", names: ["id", "versionId"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/versions/${SEGMENT}/approve$`), operation: "approvePositionVersion", names: ["id", "versionId"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/versions/${SEGMENT}/return$`), operation: "returnPositionVersion", names: ["id", "versionId"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/versions/${SEGMENT}/return-to-draft$`), operation: "returnPositionVersionToDraft", names: ["id", "versionId"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/versions/${SEGMENT}/discard$`), operation: "discardPositionVersion", names: ["id", "versionId"] },
];

/** The position operation a request names, or undefined for any method and path the contract does not declare (there is no delete). */
export function positionRouteOf(method: string | undefined, path: string): PositionRoute | undefined {
  if (method === undefined || (path !== BASE && !path.startsWith(`${BASE}/`))) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (!match) continue;
    const found: PositionRoute = { operation: route.operation };
    route.names.forEach((name, index) => { found[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

const OPERATIONS_WITH_BODY: readonly PositionOperation[] = [
  "createPosition", "searchPositions", "updatePosition", "linkPersonToPosition", "namePositionApprover", "changePositionOwner", "createPositionVersion",
  "updatePositionVersion", "approvePositionVersion", "returnPositionVersion", "returnPositionVersionToDraft",
];
/** Every operation but a read takes a body (the search is a POST so its keyword stays out of the address); some changes take none. */
export const positionOperationTakesBody = (operation: PositionOperation): boolean => OPERATIONS_WITH_BODY.includes(operation);

/** The operations whose body may reach 24,000 characters (wording up to 20,000, and a title and the rest). */
export const positionOperationTakesLongBody = (operation: PositionOperation): boolean =>
  ["createPosition", "createPositionVersion", "updatePositionVersion"].includes(operation);

// ----- the query of a list and the page it gives -----

const LIST_PARAMETERS = ["issue", "positionType", "status", "reviewOverdue", "mine", "stakeholderRole", "clientRole", "pageSize", "cursor"];
const POSITION_TYPES = ["position-statement", "key-message", "template", "question-handling-note"];
const VIEWER_STATUSES = ["draft", "in-review", "approved", "retired", "discarded"];
const isBoolean = (value: string) => value === "true" || value === "false";

/** The contract's limit on each parameter. `true` when the value is inside it. */
const WITHIN_LIMITS: Record<string, (value: string) => boolean> = {
  issue: (value) => UUID.test(value),
  positionType: (value) => POSITION_TYPES.includes(value),
  status: (value) => VIEWER_STATUSES.includes(value),
  reviewOverdue: isBoolean,
  mine: isBoolean,
  stakeholderRole: (value) => UUID.test(value),
  clientRole: (value) => UUID.test(value),
  pageSize: (value) => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100,
  cursor: (value) => value.length >= 1 && value.length <= 2048,
};

interface PageAsked { cursorKey: CursorKey; cursor: string | undefined; pageSize: number | undefined; bound: BoundQuery; now: Date }

/** One page of cards, in order. A cursor is bound to its query, so it holds no keyword or filter value and cannot be used with another. */
async function cardPage(reader: RegisterReader, asked: PageAsked, ordered: readonly LibraryEntry[]): Promise<PositionDoorOutcome> {
  const pageSize = asked.pageSize ?? await reader.defaultPageSize();
  const bound = { ...asked.bound, pageSize };
  const start = asked.cursor === undefined ? "0" : readCursor(asked.cursorKey, asked.cursor, bound);
  if (start === undefined || !/^\d{1,5}$/.test(start)) return refused("cursor");
  const rows = ordered.slice(Number(start), Number(start) + pageSize);
  const issues = await visibleIssuesOf(reader, rows);
  if (!issues.ok) return problemOfRead(reader, issues.failure, "many");
  const next = Number(start) + pageSize;
  const nextCursor = next < ordered.length ? issueCursor(asked.cursorKey, String(next), bound) : undefined;
  return ok({ items: rows.map((entry) => cardOf(entry, issues.value, asked.now)), ...(nextCursor === undefined ? {} : { nextCursor }) });
}

const nowOf = (services: PositionDoorServices): Date => (services.now ?? (() => new Date()))();

/** GET /api/v1/positions: one page of the positions the user may open, by title. */
export async function listPositionsDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, LIST_PARAMETERS);
  if (refusal) return refusal;
  const bad = Object.entries(values).find(([name, value]) => WITHIN_LIMITS[name]?.(value) === false);
  if (bad) return refused(bad[0]);
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const library = await readLibrary(reader);
  if (!library.ok) return problemOfRead(reader, library.failure, "many");
  const filters: PositionFilters = {
    issue: values.issue?.toLowerCase(), positionType: values.positionType, status: values.status,
    ...(values.reviewOverdue === undefined ? {} : { reviewOverdue: values.reviewOverdue === "true" }),
    ...(values.mine === undefined ? {} : { mine: values.mine === "true" }),
    stakeholderRole: values.stakeholderRole?.toLowerCase(), clientRole: values.clientRole?.toLowerCase(),
  };
  const now = nowOf(services);
  const matched = await matchingPositions(reader, library.value.entries, filters, await reader.user(), now);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const pageSize = values.pageSize === undefined ? undefined : Number(values.pageSize);
  return cardPage(reader, { cursorKey: services.cursorKey, cursor: values.cursor, pageSize, bound: { door: "positions", ...filters }, now }, matched.value);
}

/** POST /api/v1/positions/search: a keyword (2 to 200 characters) over the title and the wording the caller is shown. */
export async function searchPositionsDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const body = call.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) return refused("body");
  const { keyword, cursor, ...others } = body as Record<string, unknown>;
  for (const name of Object.keys(others)) return refused(name.slice(0, 60));
  if (typeof keyword !== "string" || keyword.trim().length < 2 || keyword.length > 200) return refused("keyword");
  if (cursor !== undefined && (typeof cursor !== "string" || !WITHIN_LIMITS.cursor(cursor))) return refused("cursor");
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const library = await readLibrary(reader);
  if (!library.ok) return problemOfRead(reader, library.failure, "many");
  const now = nowOf(services);
  const matched = await matchingPositions(reader, library.value.entries, { keyword: keyword.trim() }, await reader.user(), now);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  return cardPage(reader, { cursorKey: services.cursorKey, cursor, pageSize: undefined, bound: { door: "positions-search", keyword: keyword.trim() }, now }, matched.value);
}

/** One position the caller may open, with the versions of it they may open; undefined when the position is missing or hidden. */
export async function readPosition(reader: RegisterReader, id: string): Promise<{ ok: true; value: LibraryEntry | undefined } | { ok: false; failure: Parameters<typeof problemOfRead>[1] }> {
  const position = await reader.readOne("position", id, POSITION_FIELDS);
  if (!position.ok) return position;
  if (position.value === undefined) return { ok: true, value: undefined };
  const versions = await reader.listIn("position-version", "position", [id], { fields: VERSION_FIELDS });
  if (!versions.ok) return versions;
  return { ok: true, value: { position: position.value as StoredRecord, versions: versions.value } };
}

/** GET /api/v1/positions/{id}: the position page. A position, or a version of it, the caller may not open is as a missing one. */
export async function getPositionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const id = call.route.id ?? "";
  if (!UUID.test(id)) return refused("id");
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const read = await readPosition(reader, id);
  if (!read.ok) return problemOfRead(reader, read.failure, "one");
  if (read.value === undefined) return notFound;
  const view = await positionViewOf(reader, read.value, nowOf(services));
  return view.ok ? ok(view.value) : problemOfRead(reader, view.failure, "one");
}
