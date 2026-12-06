// Which navigation items a set of roles may see (F-010 FR-005, FR-006). The rows come from the
// profile's `shell.navigation` setting; this file only applies them. The navigation hides what a role cannot
// use; it is never the access control (FR-007).
import {
  NAVIGATION_CATALOGUE,
  NAVIGATION_GROUPS,
  type HubRoleId,
  type NavigationCatalogueItem,
  type NavigationGroup,
  type NavigationItemKey,
} from "./navigation-catalogue";

/** One row of the `shell.navigation` setting: the roles that see one item. */
export interface NavigationSettingRow {
  itemKey: NavigationItemKey;
  roles: HubRoleId[];
}

/** An item is allowed when any of the user's roles is in its row (the union of several roles, FR-005). */
export function allowedItemKeys(roles: readonly HubRoleId[], rows: readonly NavigationSettingRow[]): NavigationItemKey[] {
  const allowed = new Set<NavigationItemKey>();
  for (const row of rows) {
    if (row.roles.some((role) => roles.includes(role))) allowed.add(row.itemKey);
  }
  // Catalogue order, whatever the order of the rows.
  return NAVIGATION_CATALOGUE.filter((item) => allowed.has(item.itemKey)).map((item) => item.itemKey);
}

export interface AllowedGroup extends NavigationGroup {
  items: NavigationCatalogueItem[];
}

/** The groups that hold at least one allowed item, in group order. A group with no allowed item is left out. */
export function allowedGroups(allowedKeys: readonly NavigationItemKey[]): AllowedGroup[] {
  return NAVIGATION_GROUPS.map((group) => ({
    ...group,
    items: NAVIGATION_CATALOGUE.filter((item) => item.groupKey === group.groupKey && allowedKeys.includes(item.itemKey)),
  })).filter((group) => group.items.length > 0);
}
