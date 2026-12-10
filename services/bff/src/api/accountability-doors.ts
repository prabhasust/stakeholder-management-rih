// F-026 (FR-008, FR-017; CR-F026-03; contracts/accountability-bff.openapi.yaml): which request is which accountability
// operation, and the three read doors. The view is read only: the route is claimed for GET on the contract's three paths
// and nothing else, so any other method, and any other path under /api/v1/accountability, is the router's 404 with no
// store call (research R-09). Each door is listed in accountability-door-registry.ts by the task that builds it; until
// then its operation answers 501.
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { meetsStatus } from "../accountability/accountability-filters";
import { inListOrder } from "../accountability/accountability-order";
import { ownerNamesOf, readVisibleItems } from "../accountability/accountability-reads";
import type { AccountabilityItem } from "../accountability/accountability-rules";
import type { HubUserRef } from "../register/register-views";
import { ok, problemOfRead, unavailable } from "./commitment-door-call";
import {
  readerOf, type AccountabilityDoorCall, type AccountabilityDoorOutcome, type AccountabilityDoorServices, type AccountabilityRoute,
} from "./accountability-door-call";
import { accountabilityQueryOf, LIST_PARAMETERS, nextCursorOf, pageStartOf } from "./accountability-query";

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

  const read = await readVisibleItems(reader, todayOf(services));
  if (!read.ok) return problemOfRead(reader, read.failure, "many");
  const matched = read.value.items.filter((item) => meetsStatus(item, query.status));
  const names = await ownerNamesOf(reader, matched);
  if (!names.ok) return problemOfRead(reader, names.failure, "many");
  const ordered = inListOrder(matched, (ownerId) => names.value(ownerId).displayName);

  const pageSize = query.pageSize ?? await reader.defaultPageSize();
  const nextCursor = nextCursorOf(services.cursorKey, call.claims.oid, query, start + pageSize, ordered.length);
  return ok({
    rows: ordered.slice(start, start + pageSize).map((item) => rowOf(item, names.value)),
    pageSize,
    total: ordered.length,
    complete: read.value.complete,
    droppedFilters: 0,
    appliedFilters: { status: query.status },
    arrange: query.arrange,
    ...(nextCursor === undefined ? {} : { nextCursor }),
  });
}
