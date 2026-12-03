// T045 (F-010 FR-006, FR-025, SC-002): the navigation follows the FR-006 table in the profile. One seeded account per role
// (nine) sees exactly its row, in catalogue and group order (FS §9.3); an account with two roles sees both roles and the
// union of their rows. The expected rows come from the profile's navigation setting, not from the answer key, so the
// two sources check each other.
// A verification written after the shell existed (P10 gap, implementation-notes.md); the failing-first tests are T019,
// T043 and T044.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { HUB_ROLE_IDS, HUB_ROLE_LABELS, NAVIGATION_GROUPS, allowedGroups, allowedItemKeys, type NavigationSettingRow } from "../../packages/navigation-catalogue";
import { multiRoleUser, singleRoleUser } from "../helpers/shell-users";
import { navigationItemKeys, signInToShell } from "./support";

const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const navigationSetting: NavigationSettingRow[] = JSON.parse(readFileSync(profilePath, "utf8")).shell.navigation;

test.use({ viewport: { width: 1280, height: 900 } });

for (const role of HUB_ROLE_IDS) {
  test(`an account holding only ${HUB_ROLE_LABELS[role]} sees exactly its FR-006 row, groups in order`, async ({ page }) => {
    const user = singleRoleUser(role);
    const expected = allowedItemKeys([role], navigationSetting);
    await signInToShell(page, user);
    expect(await navigationItemKeys(page)).toEqual(expected);
    const groups = await page.getByTestId("shell-navigation").locator("[data-testid^='nav-group-']").evaluateAll((sections) =>
      sections.map((section) => (section.getAttribute("data-testid") ?? "").replace("nav-group-", "")),
    );
    expect(groups).toEqual(allowedGroups(expected).map((group) => group.groupKey));
    // Group order is the FS §9.3 order whatever the role.
    const order = NAVIGATION_GROUPS.map((group) => group.groupKey);
    expect([...groups].sort((a, b) => order.indexOf(a as never) - order.indexOf(b as never))).toEqual(groups);
  });
}

test("an account with two or more roles sees each role and the union of their rows", async ({ page }) => {
  const user = multiRoleUser();
  await signInToShell(page, user);
  expect(await navigationItemKeys(page)).toEqual(allowedItemKeys(user.roleIds, navigationSetting));
  await page.getByTestId("user-menu-button").click();
  await expect(page.getByTestId("user-menu-role")).toHaveText(user.roleIds.map((role) => HUB_ROLE_LABELS[role]));
});
