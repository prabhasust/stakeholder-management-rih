// What an address shows (F-010 FR-007, FR-008, FR-013, FR-030; contracts/shell-ui.md section 1).
// A plain function of the path, the user's roles and the settings. It never calls the backend, so the answer
// cannot depend on whether a record exists (threat T-02). The navigation hides what a role cannot use, but this
// decision is not the access control: no business data sits behind any item yet, and later endpoints check the user.
import type { HubRoleId, NavigationCatalogueItem, NavigationSettingRow } from "../../../../../packages/navigation-catalogue";

export type RouteDecision =
  | { kind: "home" }
  | { kind: "not_ready_yet"; item: NavigationCatalogueItem }
  /** A page a later feature has built (`built: true`). Nothing is built beyond Home in F-010. */
  | { kind: "item_page"; item: NavigationCatalogueItem }
  | { kind: "refused"; item: NavigationCatalogueItem; rolesNeeded: HubRoleId[] }
  | { kind: "not_found" };

/** The path without a query, a fragment or a trailing slash. An empty path is the home path. */
function cleanPath(path: string): string {
  const withoutExtras = path.split(/[?#]/)[0];
  const trimmed = withoutExtras.length > 1 ? withoutExtras.replace(/\/+$/, "") : withoutExtras;
  return trimmed === "" ? "/" : trimmed;
}

export function decideRoute(
  path: string,
  roles: readonly HubRoleId[],
  catalogue: readonly NavigationCatalogueItem[],
  navigationSetting: readonly NavigationSettingRow[],
): RouteDecision {
  const clean = cleanPath(path);
  if (clean === "/") return { kind: "home" };

  // The item whose path is the whole address or the start of it (`/stakeholders` and `/stakeholders/ABC`).
  const item = catalogue.find((candidate) => candidate.path !== "/" && (clean === candidate.path || clean.startsWith(`${candidate.path}/`)));
  if (!item) return { kind: "not_found" };

  const rolesNeeded = navigationSetting.find((row) => row.itemKey === item.itemKey)?.roles ?? [];
  if (!rolesNeeded.some((role) => roles.includes(role))) return { kind: "refused", item, rolesNeeded };

  // Allowed: the item's own address shows its page or the not-ready-yet page; anything under it is not found.
  if (clean !== item.path) return { kind: "not_found" };
  return item.built ? { kind: "item_page", item } : { kind: "not_ready_yet", item };
}
