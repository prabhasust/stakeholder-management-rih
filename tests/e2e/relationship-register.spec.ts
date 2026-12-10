// F-025 T050 (TS-20; FR-017, FR-018, FR-007; CR-F025-03 part B): the register's list in the started web app. Each card and row shows the
// relationship status chip in icon and word; the status filter is offered only to a holder of the column profile and narrows the list to
// the key's stakeholders; the register keeps its own order.
import { expect, test } from "@playwright/test";
import { entriesOf, expectedOf, holders, nonHolders, openAs, shownStakeholderIds } from "./relationship-support";

test.use({ viewport: { width: 1280, height: 900 } });

test("fr_017 a holder's list shows a chip with an icon and a word on every row", async ({ page }) => {
  await openAs(page, holders()[0], "/stakeholders");
  await page.getByRole("button", { name: "Table" }).click();
  const chips = page.getByTestId("relationship-status-chip");
  await expect(chips.first()).toBeVisible({ timeout: 30_000 });
  for (const chip of await chips.all()) {
    await expect(chip.locator("svg")).toHaveCount(1);
    await expect(chip).toHaveText(/^(Strong|Steady|Cooling|At risk|Not assessed)$/);
  }
});

test("fr_018 a holder is offered the five statuses, and Cooling narrows the list to the key's cooling stakeholders", async ({ page }) => {
  const holder = holders()[0];
  await openAs(page, holder, "/stakeholders");
  const filter = page.getByRole("combobox", { name: /relationship status/i });
  // The filter is offered once the first cards show a status (the page learns the caller is a holder from them).
  await expect(filter.locator("option")).toHaveText(["Any", "Strong", "Steady", "Cooling", "At risk", "Not assessed"], { timeout: 30_000 });
  await filter.selectOption("cooling");
  await expect(page.getByTestId("result-count")).toBeVisible();
  // Everything listed is a stakeholder the answer key's status filter lists for this user.
  const volume = entriesOf("ASM-VOLUME-STATUS").find((entry) => entry.seededUser === holder)!;
  const allowed = new Set(expectedOf(volume).priorityOrder?.[0].stakeholderIds ?? []);
  await page.getByRole("button", { name: "Table" }).click();
  for (const id of await shownStakeholderIds(page, "stakeholder-list")) expect(allowed.has(id), id).toBe(true);
});

test("fr_007 a caller without the profile sees Hidden on every chip and is offered no status filter", async ({ page }) => {
  await openAs(page, nonHolders()[0], "/stakeholders");
  await page.getByRole("button", { name: "Table" }).click();
  const chips = page.getByTestId("relationship-status-chip");
  await expect(chips.first()).toHaveText("Hidden");
  for (const chip of await chips.all()) await expect(chip).toHaveText("Hidden");
  await expect(page.getByRole("combobox", { name: /relationship status/i })).toHaveCount(0);
});
