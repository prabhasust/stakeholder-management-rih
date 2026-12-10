// F-026 (FR-008, FR-017; CR-F026-03; contracts/accountability-bff.openapi.yaml): which request is which accountability
// operation, and the three read doors. The view is read only: the route is claimed for GET on the contract's three paths
// and nothing else, so any other method, and any other path under /api/v1/accountability, is the router's 404 with no
// store call (research R-09). Each door is listed in accountability-door-registry.ts by the task that builds it; until
// then its operation answers 501.
import type { AccountabilityRoute } from "./accountability-door-call";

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
