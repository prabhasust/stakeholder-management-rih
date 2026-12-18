// F-021 T018 (FR-035; CR-F021-07; contracts/commitment-bff.openapi.yaml): which request is which commitment operation.
// The doors themselves are added by their own tasks and listed in commitment-door-registry.ts; until a door is built
// its operation answers 501, so the route is there and nothing is served by accident.
import { boardColumn, canberraDateOf } from "../../../../packages/commitment-rules";
import {
  BOARD_COLUMN_ORDER, columnRowsOf, COLUMN_ROWS, groupTotalsOf, inListOrder, matchingCommitments, removedCommitments,
} from "../commitments/commitment-lists";
import { commitmentEntryKind } from "../commitments/commitment-entry-kind";
import { registerTimelineEntryKind } from "../timeline/entry-kinds";
import { summaryOf } from "../commitments/commitment-summary";
import { COMMITMENT_FIELDS, commitmentRowsOf, commitmentViewOf, dueFactsOf } from "../commitments/commitment-page";
import { BOARD_FILTER_PARAMETERS, commitmentPageReply, filtersOf, LIST_PARAMETERS, removedPageReply } from "./commitment-list-query";
import {
  checkedQuery, notFound, ok, problemOfRead, readerOf, refused, unavailable, UUID,
  type CommitmentDoorCall, type CommitmentDoorOutcome, type CommitmentDoorServices, type CommitmentOperation, type CommitmentRoute,
} from "./commitment-door-call";

export type { CommitmentDoorOutcome, CommitmentDoorServices, CommitmentRoute } from "./commitment-door-call";

/**
 * F-021 registers its kind with the timeline block when this file is loaded (FR-026), as F-016 does for interactions. A test
 * that registers its own kind with the id "commitment" calls this first to take the real one away.
 */
export const removeCommitmentEntryKind = registerTimelineEntryKind(commitmentEntryKind);

/** The Canberra date of the request's instant: every door judges overdue and due soon on this one day (data-model 3). */
export const todayOf = (services: CommitmentDoorServices): string => canberraDateOf((services.now ?? (() => new Date()))());

const BASE = "/api/v1/commitments";
const SEGMENT = "([^/]+)";

/** Method, path under the base and operation, in the contract's order. The fixed paths come before `{id}`. */
const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: CommitmentOperation; names: ReadonlyArray<keyof Omit<CommitmentRoute, "operation">> }> = [
  { method: "GET", pattern: /^$/, operation: "listCommitments", names: [] },
  { method: "POST", pattern: /^$/, operation: "createCommitment", names: [] },
  { method: "GET", pattern: /^\/board$/, operation: "getCommitmentBoard", names: [] },
  { method: "GET", pattern: /^\/mine\/summary$/, operation: "getMyCommitmentsSummary", names: [] },
  { method: "GET", pattern: /^\/removed$/, operation: "listRemovedCommitments", names: [] },
  { method: "GET", pattern: new RegExp(`^/${SEGMENT}$`), operation: "getCommitment", names: ["id"] },
  { method: "PATCH", pattern: new RegExp(`^/${SEGMENT}$`), operation: "updateCommitment", names: ["id"] },
  { method: "DELETE", pattern: new RegExp(`^/${SEGMENT}$`), operation: "deleteCommitment", names: ["id"] },
  { method: "PUT", pattern: new RegExp(`^/${SEGMENT}/status$`), operation: "changeCommitmentStatus", names: ["id"] },
  { method: "PUT", pattern: new RegExp(`^/${SEGMENT}/owner$`), operation: "changeCommitmentOwner", names: ["id"] },
  { method: "PUT", pattern: new RegExp(`^/${SEGMENT}/consulted-and-informed$`), operation: "changeConsultedAndInformed", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/people$`), operation: "addCommitmentPersonLink", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/people/${SEGMENT}/end$`), operation: "endCommitmentPersonLink", names: ["id", "linkId"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/remove$`), operation: "removeCommitment", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/${SEGMENT}/restore$`), operation: "restoreCommitment", names: ["id"] },
];

/** The commitment operation a request names, or undefined for any method and path the contract does not declare. */
export function commitmentRouteOf(method: string | undefined, path: string): CommitmentRoute | undefined {
  if (method === undefined || (path !== BASE && !path.startsWith(`${BASE}/`))) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (!match) continue;
    const found: CommitmentRoute = { operation: route.operation };
    route.names.forEach((name, index) => { found[name] = match[index + 1]; });
    return found;
  }
  return undefined;
}

/** The changing operations whose contract has no request body: the path names all they need. */
const WRITES_WITHOUT_BODY: readonly CommitmentOperation[] = ["deleteCommitment", "endCommitmentPersonLink", "restoreCommitment"];

export function commitmentOperationTakesBody(operation: CommitmentOperation): boolean {
  if (WRITES_WITHOUT_BODY.includes(operation)) return false;
  return ROUTES.find((route) => route.operation === operation)?.method !== "GET";
}

/** GET /api/v1/commitments/{id}: the commitment page. A restricted commitment's read is logged by F-006, and fails closed. */
export async function getCommitmentDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const id = call.route.id ?? "";
  if (!UUID.test(id)) return refused("id");
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const row = await reader.readOne("commitment", id, COMMITMENT_FIELDS);
  if (!row.ok) return problemOfRead(reader, row.failure, "one");
  if (row.value === undefined) return notFound;
  const view = await commitmentViewOf(reader, row.value, todayOf(services));
  return view.ok ? ok(view.value) : problemOfRead(reader, view.failure, "one");
}

/** GET /api/v1/commitments: one page of the list, the two pinned groups first (data-model 3, research R-10). */
export async function listCommitmentsDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, LIST_PARAMETERS);
  if (refusal) return refusal;
  const asked = filtersOf(values);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const today = todayOf(services);
  const matched = await matchingCommitments(reader, asked.filters, today);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const ordered = inListOrder(matched.value.rows, today, asked.sort);
  const request = { cursorKey: services.cursorKey, values, bound: { door: "commitments", ...asked.filters, sort: asked.sort } };
  return commitmentPageReply(reader, request, ordered, { complete: matched.value.complete, groupTotals: groupTotalsOf(ordered, today) }, today);
}

/** GET /api/v1/commitments/board: the four columns, each with its first page and the number that match in all. */
export async function getCommitmentBoardDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, BOARD_FILTER_PARAMETERS);
  if (refusal) return refusal;
  const asked = filtersOf(values);
  if ("refusal" in asked) return asked.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const today = todayOf(services);
  // The board reads every status; Cancelled is on no column, so the column split below leaves it out.
  const matched = await matchingCommitments(reader, { ...asked.filters, status: "all" }, today);
  if (!matched.ok) return problemOfRead(reader, matched.failure, "many");
  const columns = [];
  for (const column of BOARD_COLUMN_ORDER) {
    const inColumn = columnRowsOf(column, matched.value.rows.filter((row) => boardColumn(dueFactsOf(row), today) === column));
    const rows = await commitmentRowsOf(reader, inColumn.slice(0, COLUMN_ROWS), today);
    if (!rows.ok) return problemOfRead(reader, rows.failure, "many");
    columns.push({ column, rows: rows.value, total: inColumn.length });
  }
  return ok({ columns, complete: matched.value.complete });
}

/** GET /api/v1/commitments/mine/summary: Home's hero count, "Due soon" card and whether the list may be opened. */
export async function getMyCommitmentsSummaryDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const summary = await summaryOf(reader, todayOf(services));
  return summary.ok ? ok(summary.value) : problemOfRead(reader, summary.failure, "many");
}

/** GET /api/v1/commitments/removed: the removed commitments this user's role may restore, newest removal first. */
export async function listRemovedCommitmentsDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const { values, refusal } = checkedQuery(call.query, ["pageSize", "cursor"]);
  if (refusal) return refusal;
  const outside = filtersOf(values);
  if ("refusal" in outside) return outside.refusal;
  const reader = readerOf(services, call);
  if (!reader || !services.cursorKey) return unavailable;
  const removed = await removedCommitments(reader);
  if (!removed.ok) return problemOfRead(reader, removed.failure, "many");
  const pageSize = values.pageSize === undefined ? await reader.defaultPageSize() : Number(values.pageSize);
  return removedPageReply({ cursorKey: services.cursorKey, values, bound: { door: "commitments-removed" } }, pageSize, removed.value.rows);
}
