// A test-only copy of the navigation catalogue with one made-up item that is not built.
// Why: every real item now has a screen, so the "not ready yet" checks need an item that is not built.
// The real catalogue and the product settings are left as they are.
// This file only imports types from the catalogue package, so a test can use it inside a vi.mock of that package.
import type { NavigationCatalogueItem, NavigationItemKey, NavigationSettingRow } from "../../packages/navigation-catalogue";

export const NOT_READY_TEST_KEY = "test-only-not-ready" as NavigationItemKey;
export const NOT_READY_TEST_PATH = "/test-only-not-ready";

/** The same roles as Briefings. */
const BRIEFINGS_ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"] as const;

const notReadyItem: NavigationCatalogueItem = {
  groupKey: "insight",
  itemKey: NOT_READY_TEST_KEY,
  title: "Test only not ready",
  path: NOT_READY_TEST_PATH,
  built: false,
};

export function catalogueWithNotReadyItem(catalogue: readonly NavigationCatalogueItem[]): readonly NavigationCatalogueItem[] {
  return [...catalogue, notReadyItem];
}

export function rowsWithNotReadyItem(rows: readonly NavigationSettingRow[]): NavigationSettingRow[] {
  return [...rows, { itemKey: NOT_READY_TEST_KEY, roles: [...BRIEFINGS_ROLES] }];
}
