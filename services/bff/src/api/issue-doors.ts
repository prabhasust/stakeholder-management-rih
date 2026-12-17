// F-022 T029 (FR-003, FR-004, FR-005, FR-007, FR-008, FR-037; contracts/issues-positions-bff.openapi.yaml): which request is which issue
// operation, and the four read doors. The write doors are in issue-write-doors.ts and are listed with these in
// issue-door-registry.ts; an operation with no door there answers 501, so a half-built feature serves nothing by accident.
// Every read goes through F-006's decide, read and log steps as the signed-in user (reader.ts), so an issue or a link the viewer may
// not open is neither listed nor counted, and a read of a restricted or ring-fenced issue is access-logged once per request.
import { hubUserNamesOf } from "../register/register-facts";
import { matchingIssues, type IssueFilters } from "../issues/issue-list";
import { issueViewOf, linkedPeopleOf } from "../issues/issue-page";
import { ISSUE_PAGE_FIELDS, ISSUE_TYPES, issueCardOf } from "../issues/issue-views";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import { checkLens, lensBinding, lensSentOf, lensSentOfBody, rowsMatchingLens } from "../role-lens/lens-for-lists";
import { issueCursor, readCursor, type BoundQuery, type CursorKey } from "./record-cursor";
import {
  checkedQuery, notFound, ok, problemOfRead, readerOf, refused, unavailable, UUID,
  type IssueDoorCall, type IssueDoorOutcome, type IssueDoorServices, type IssueOperation, type IssueRoute,
} from "./issue-door-call";

export const BASE = "/api/v1/issues";
const SEGMENT = "([^/]+)";

/** Method, path under the base and operation. The fixed paths come before `{id}`. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: IssueOperation; hasId: boolean }> = [
  { method: "GET", pattern: /^$/, operation: "listIssues", hasId: false },
  { method: "POST", pattern: /^$/, operation: "createIssue", hasId: false },
  { method: "POST", pattern: /^\/search$/, operation: "searchIssues", hasId: false },
  { method: "GET", pattern: /^\/prefill$/, operation: "prefillIssueFromInteraction", hasId: false },
  { method: "GET", pattern: new RegExp(`^/${SEGMENT}$`), operation: "getIssue", hasId: true },
  { method: "PATCH", pattern: new RegExp(`^/${SEGMENT}$`), operation: "updateIssue", hasId: true },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/links$`), operation: "linkToIssue", hasId: true },
];

/** The issue operation a request names, or undefined for any method and path the contract does not declare (there is no delete). */
export function issueRouteOf(method: string | undefined, path: string): IssueRoute | undefined {
  if (method === undefined || (path !== BASE && !path.startsWith(`${BASE}/`))) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (match) return route.hasId ? { operation: route.operation, id: match[1] } : { operation: route.operation };
  }
  return undefined;
}

/** Every operation but a read takes a body (the search is a POST so its keyword stays out of the address). */
export const issueOperationTakesBody = (operation: IssueOperation): boolean =>
  ["createIssue", "searchIssues", "updateIssue", "linkToIssue"].includes(operation);

/** The two operations whose body may reach 24,000 characters (state of play, description and up to 100 links). */
export const issueOperationTakesLongBody = (operation: IssueOperation): boolean => operation === "createIssue" || operation === "updateIssue";

// ----- the query of a list and the page it gives -----

// `internalRole` and `externalRole` are F-015's role lens (pr feedback 5, ruling 3); `stakeholderRole` and `clientRole` are F-022's own filters.
const LIST_PARAMETERS = ["issueType", "status", "stakeholderRole", "clientRole", "internalRole", "externalRole", "pageSize", "cursor"];

/** The contract's limit on each parameter. `true` when the value is inside it. */
const WITHIN_LIMITS: Record<string, (value: string) => boolean> = {
  issueType: (value) => (ISSUE_TYPES as readonly string[]).includes(value),
  status: (value) => value === "open" || value === "closed",
  stakeholderRole: (value) => UUID.test(value),
  clientRole: (value) => UUID.test(value),
  internalRole: (value) => UUID.test(value),
  externalRole: (value) => UUID.test(value),
  pageSize: (value) => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100,
  cursor: (value) => value.length >= 1 && value.length <= 2048,
};

interface PageAsked { cursorKey: CursorKey; cursor: string | undefined; pageSize: number | undefined; bound: BoundQuery; lensComplete?: boolean }

/** One page of cards, in order. A cursor is bound to its query, so it holds no keyword or filter value and cannot be used with another. */
async function cardPage(reader: RegisterReader, asked: PageAsked, ordered: readonly StoredRecord[]): Promise<IssueDoorOutcome> {
  const pageSize = asked.pageSize ?? await reader.defaultPageSize();
  const bound = { ...asked.bound, pageSize };
  const start = asked.cursor === undefined ? "0" : readCursor(asked.cursorKey, asked.cursor, bound);
  if (start === undefined || !/^\d{1,5}$/.test(start)) return refused("cursor");
  const rows = ordered.slice(Number(start), Number(start) + pageSize);
  const owners = await hubUserNamesOf(reader, [...new Set(rows.map((row) => String(row.responsiblePerson)))]);
  if (!owners.ok) return problemOfRead(reader, owners.failure, "many");
  const next = Number(start) + pageSize;
  const nextCursor = next < ordered.length ? issueCursor(asked.cursorKey, String(next), bound) : undefined;
  // `lensComplete` is named only when it is false: the lens read stopped before every link, so the list may be short (F-015 W-15).
  return ok({
    items: rows.map((row) => issueCardOf(row, owners.value)), ...(nextCursor === undefined ? {} : { nextCursor }),
    ...(asked.lensComplete === false ? { lensComplete: false } : {}),
  });
}

/** GET /api/v1/issues: one page of the issues the user may open, newest change first. */
export async function listIssuesDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, LIST_PARAMETERS);
  if (refusal) return refusal;
  const bad = Object.entries(values).find(([name, value]) => WITHIN_LIMITS[name]?.(value) === false);
  if (bad) return refused(bad[0]);
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const filters: IssueFilters = {
    issueType: values.issueType, status: values.status, stakeholderRole: values.stakeholderRole?.toLowerCase(), clientRole: values.clientRole?.toLowerCase(),
  };
  // F-015's role lens, checked against the role list before any issue is read.
  const lens = await checkLens(reader.request, lensSentOf(values));
  if (!lens.ok) return "field" in lens ? refused(lens.field) : problemOfRead(reader, lens.failure, "many");
  const matched = await matchingIssues(reader, filters);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const lensed = await rowsMatchingLens(reader.request, lens.lens, matched.value.rows, (row) => row.id);
  if (!lensed.ok) return problemOfRead(reader, lensed.failure, "many");
  const pageSize = values.pageSize === undefined ? undefined : Number(values.pageSize);
  return cardPage(
    reader, { cursorKey: services.cursorKey, cursor: values.cursor, pageSize, bound: { door: "issues", ...filters, ...lensBinding(lens.lens) }, lensComplete: lensed.complete }, lensed.rows,
  );
}

/** POST /api/v1/issues/search: a keyword (2 to 200 characters) over the title and the state of play. */
export async function searchIssuesDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const body = call.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) return refused("body");
  const { keyword, cursor, lens: lensSent, ...others } = body as Record<string, unknown>;
  for (const name of Object.keys(others)) return refused(name.slice(0, 60));
  if (typeof keyword !== "string" || keyword.trim().length < 2 || keyword.length > 200) return refused("keyword");
  if (cursor !== undefined && (typeof cursor !== "string" || !WITHIN_LIMITS.cursor(cursor))) return refused("cursor");
  const sent = lensSentOfBody(lensSent);
  if ("field" in sent) return refused(sent.field);
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const lens = await checkLens(reader.request, sent.sent, "lens.");
  if (!lens.ok) return "field" in lens ? refused(lens.field) : problemOfRead(reader, lens.failure, "many");
  const matched = await matchingIssues(reader, { keyword: keyword.trim() });
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const lensed = await rowsMatchingLens(reader.request, lens.lens, matched.value.rows, (row) => row.id);
  if (!lensed.ok) return problemOfRead(reader, lensed.failure, "many");
  return cardPage(
    reader, { cursorKey: services.cursorKey, cursor, pageSize: undefined, bound: { door: "issues-search", keyword: keyword.trim(), ...lensBinding(lens.lens) }, lensComplete: lensed.complete },
    lensed.rows,
  );
}

/** GET /api/v1/issues/prefill?interaction={id}: the people an issue made from this interaction starts with, as far as the user may open them. */
export async function prefillIssueFromInteractionDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["interaction"]);
  if (refusal) return refusal;
  if (values.interaction === undefined || !UUID.test(values.interaction)) return refused("interaction");
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const interaction = await reader.readOne("interaction", values.interaction, ["subject", "removal"]);
  if (!interaction.ok) return problemOfRead(reader, interaction.failure, "one");
  const removed = interaction.value?.removal === "archived" || interaction.value?.removal === "soft-deleted";
  if (interaction.value === undefined || removed) return notFound;
  const people = await linkedPeopleOf(reader, interaction.value.id);
  if (!people.ok) return problemOfRead(reader, people.failure, "many");
  return ok({
    interaction: { id: interaction.value.id, title: String(interaction.value.subject ?? "").slice(0, 400) },
    // The contract's person has no organisation: a prefill only says who and in which role.
    people: people.value.slice(0, 100).map(({ person, displayName, role }) => ({ person, displayName, role })),
  });
}

/** GET /api/v1/issues/{id}: the issue page. A restricted or ring-fenced issue's read is logged by F-006, and fails closed. */
export async function getIssueDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  const id = call.route.id ?? "";
  if (!UUID.test(id)) return refused("id");
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const row = await reader.readOne("issue", id, ISSUE_PAGE_FIELDS);
  if (!row.ok) return problemOfRead(reader, row.failure, "one");
  if (row.value === undefined) return notFound;
  const view = await issueViewOf(reader, row.value);
  return view.ok ? ok(view.value) : problemOfRead(reader, view.failure, "one");
}
