// F-026 (FR-008, FR-017; CR-F026-03; contracts/accountability-bff.openapi.yaml): which request is which accountability
// operation, and the three read doors. The view is read only: the route is claimed for GET on the contract's three paths
// and nothing else, so any other method, and any other path under /api/v1/accountability, is the router's 404 with no
// store call (research R-09). Each door is listed in accountability-door-registry.ts by the task that builds it; until
// then its operation answers 501.
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { filteredItems, meetsColumnView, meetsStatus } from "../accountability/accountability-filters";
import { boardColumnsOf } from "../accountability/accountability-board";
import { inBoardOrder, inListOrder } from "../accountability/accountability-order";
import { ownerNamesOf, readVisibleItems } from "../accountability/accountability-reads";
import { ownerChoicesOf } from "../accountability/owner-choices";
import type { AccountabilityItem } from "../accountability/accountability-rules";
import type { HubUserRef } from "../register/register-views";
import { checkedQuery, ok, problemOfRead, unavailable } from "./commitment-door-call";
import {
  readerOf, type AccountabilityDoorCall, type AccountabilityDoorOutcome, type AccountabilityDoorServices, type AccountabilityRoute,
} from "./accountability-door-call";
import { accountabilityQueryOf, BOARD_PARAMETERS, LIST_PARAMETERS, nextCursorOf, pageStartOf } from "./accountability-query";

const BASE = "/api/v1/accountability";

const ROUTES: Readonly<Record<string, AccountabilityRoute["operation"]>> = {
  [BASE]: "listAccountabilityItems",
  [`${BASE}/board`]: "getAccountabilityBoard",
  [`${BASE}/owners`]: "listAccountabilityOwners",
};

/** The accountability operation a request names, or undefined for any method and path the contract does not declare. */
export function accountabilityRouteOf(method: string | undefined, path: string): AccountabilityRoute | undefined {
  if (method !== "GET" || !Object.hasOwn(ROUTES, path)) return undefined;
  return { operation: ROUTES[path] };
}

/** Whether a path is under the accountability base, so a method or path the view does not serve gets its not_found problem. */
export function isUnderAccountabilityBase(path: string): boolean {
  return path === BASE || path.startsWith(`${BASE}/`);
}

// ---------------------------------------------------------------------------------------------------- the read doors

/** The Canberra date of the request: every door judges overdue and due soon on this one day (data-model section 3). */
const todayOf = (services: AccountabilityDoorServices): string => canberraDateOf((services.now ?? (() => new Date()))());

/** One item as the contract row: the owner named as F-014 names hub users; scope is never returned. */
function rowOf(item: AccountabilityItem, nameOf: (hubUserId: string) => HubUserRef) {
  return {
    id: item.id, type: item.type, title: item.title, owner: item.ownerId === null ? null : nameOf(item.ownerId),
    dueDate: item.dueDate, status: item.status, open: item.open, dueState: item.dueState, boardColumn: item.boardColumn, sensitivity: item.sensitivity,
  };
}

/**
 * GET /api/v1/accountability: one page of the list, grouped by owner (data-model section 6). The query and the cursor are
 * checked before any store read. Every number is over the items returned to this user.
 */
export async function listAccountabilityItemsDoor(services: AccountabilityDoorServices, call: AccountabilityDoorCall): Promise<AccountabilityDoorOutcome> {
  const asked = accountabilityQueryOf(call.query, LIST_PARAMETERS);
  if ("refusal" in asked) return asked.refusal;
  const { query } = asked;
  if (!services.cursorKey) return unavailable;
  const start = pageStartOf(services.cursorKey, call.claims.oid, query);
  if (typeof start !== "number") return start.refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;

  const read = await filteredItems(reader, todayOf(services), query);
  if (!read.ok) return problemOfRead(reader, read.failure, "many");
  const { items, complete, droppedFilters, applied, nameOf } = read.value;
  const ordered = query.arrange === "column"
    ? inBoardOrder(items.filter((item) => meetsColumnView(item, query)))
    : inListOrder(items.filter((item) => meetsStatus(item, query.status)), (ownerId) => nameOf(ownerId).displayName);

  const pageSize = query.pageSize ?? await reader.defaultPageSize();
  const nextCursor = nextCursorOf(services.cursorKey, call.claims.oid, query, start + pageSize, ordered.length);
  return ok({
    rows: ordered.slice(start, start + pageSize).map((item) => rowOf(item, nameOf)),
    pageSize,
    total: ordered.length,
    complete,
    droppedFilters,
    appliedFilters: { ...applied, status: query.status, ...(query.column === undefined ? {} : { column: query.column }) },
    arrange: query.arrange,
    ...(nextCursor === undefined ? {} : { nextCursor }),
  });
}

/**
 * GET /api/v1/accountability/owners: the owner choices of the filter bar (data-model section 7). It takes no parameter.
 * The items are read as for the list with no filter, so the choices are always the owners of what the user may see.
 */
export async function listAccountabilityOwnersDoor(services: AccountabilityDoorServices, call: AccountabilityDoorCall): Promise<AccountabilityDoorOutcome> {
  const { refusal } = checkedQuery(call.query, []);
  if (refusal) return refusal;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const read = await readVisibleItems(reader, todayOf(services));
  if (!read.ok) return problemOfRead(reader, read.failure, "many");
  const names = await ownerNamesOf(reader, read.value.items);
  if (!names.ok) return problemOfRead(reader, names.failure, "many");
  return ok({ owners: ownerChoicesOf(read.value.items, names.value), complete: read.value.complete });
}

/**
 * GET /api/v1/accountability/board: the four columns (data-model sections 5 and 6), each with at most 25 cards and the
 * total of what it holds. It takes the same filters as the list; there is no paging, the board table pages instead.
 */
export async function getAccountabilityBoardDoor(services: AccountabilityDoorServices, call: AccountabilityDoorCall): Promise<AccountabilityDoorOutcome> {
  const asked = accountabilityQueryOf(call.query, BOARD_PARAMETERS);
  if ("refusal" in asked) return asked.refusal;
  const { query } = asked;
  const reader = readerOf(services, call);
  if (!reader) return unavailable;
  const read = await filteredItems(reader, todayOf(services), query);
  if (!read.ok) return problemOfRead(reader, read.failure, "many");
  const { items, complete, droppedFilters, applied, nameOf } = read.value;
  const columns = boardColumnsOf(items.filter((item) => meetsStatus(item, query.status)));
  return ok({
    columns: columns.map((column) => ({ column: column.column, rows: column.items.map((item) => rowOf(item, nameOf)), total: column.total })),
    complete,
    droppedFilters,
    appliedFilters: { ...applied, status: query.status },
  });
}
