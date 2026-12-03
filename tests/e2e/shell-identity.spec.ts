// T045 (F-010 FR-004, FR-005, FR-025, FR-027, SC-001): every account the shell answer key says reaches the shell signs in
// once, in simulated mode, and the shell shows exactly what the key says: the name and the role labels in the user menu,
// and the navigation items, no missing and no extra one. The user menu is closed on arrival.
// A verification written after the shell existed (P10 gap, implementation-notes.md); the failing-first tests for the
// same requirements are T019, T043 and T044.
import { expect, test } from "@playwright/test";
import { shellShownUsers } from "../helpers/shell-users";
import { navigationItemKeys, signInToShell } from "./support";

const users = shellShownUsers();

test.use({ viewport: { width: 1280, height: 900 } });

test("the answer key holds accounts that reach the shell", () => {
  expect(users.length).toBeGreaterThan(9);
});

for (const user of users) {
  test(`${user.itemId}: the name, the role labels and the navigation match the answer key`, async ({ page }) => {
    await signInToShell(page, user);
    const button = page.getByTestId("user-menu-button");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByTestId("user-menu")).toHaveCount(0);

    expect(await navigationItemKeys(page)).toEqual(user.navigationItems);

    await button.click();
    await expect(page.getByTestId("user-menu")).toContainText(user.displayName as string);
    await expect(page.getByTestId("user-menu-role")).toHaveText(user.roleLabels);
  });
}
