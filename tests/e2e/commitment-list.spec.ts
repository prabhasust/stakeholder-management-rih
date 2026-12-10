// F-021 T060 (TS-22; FR-017, FR-018, FR-022): the commitments list in the browser.
// - The "Overdue" group comes before "Due soon", each with its count; choosing a row opens the commitment's page.
// - A filter that matches nothing says so and offers "Clear all filters".
// - The list has no saved-views menu, quick-view drawer or inline cell editing; the saved-views slot is kept, empty.
// - "Show as table" from the board keeps the order of the list.
// Written first and seen to fail: it passes only once T064 builds the screens.
import { expect, test } from "@playwright/test";
import { resetRecords } from "./framework-support";
import { laidCommitment, openAs } from "./commitment-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

test("fr_017 the Overdue group is before Due soon, each with its count", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments");
  const page1 = page.getByTestId("commitments-page");
  await expect(page1.getByRole("table").first()).toBeVisible();
  const headings = await page1.getByRole("heading", { level: 3 }).allTextContents();
  const overdue = headings.findIndex((text) => /^Overdue \(\d+\)$/.test(text));
  const dueSoon = headings.findIndex((text) => /^Due soon \(\d+\)$/.test(text));
  expect(overdue).toBeGreaterThanOrEqual(0);
  expect(dueSoon).toBeGreaterThan(overdue);
});

test("fr_017 choosing a row opens the commitment's page", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments");
  await page.getByRole("link", { name: laidCommitment("COM-DUE-P8").title }).first().click();
  await expect(page).toHaveURL(new RegExp(`/my-commitments/${laidCommitment("COM-DUE-P8").id}$`));
});

test("fr_018 a keyword that matches nothing says so and 'Clear all filters' brings the list back", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments");
  await page.getByRole("searchbox").fill("zzzz no such commitment");
  await page.keyboard.press("Enter");
  await expect(page.getByText("No commitments match these filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page.getByText("No commitments match these filters.")).toHaveCount(0);
  await expect(page.getByRole("table").first()).toBeVisible();
});

test("fr_022 no saved-views menu, quick-view drawer or inline editing; the slot for the saved-views menu is kept empty", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments");
  await expect(page.getByTestId("saved-views-slot")).toBeEmpty();
  await expect(page.getByRole("button", { name: /saved views?/i })).toHaveCount(0);
  await page.getByRole("table").first().getByRole("cell").first().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("table").first().locator("input, select, textarea")).toHaveCount(0);
});

test("fr_021 the list and the board keep the same order: 'Table' after 'Board' is the list as it was", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments");
  const titles = () => page.getByTestId("commitments-page").getByRole("table").getByRole("link").allTextContents();
  await expect(page.getByRole("table").first()).toBeVisible();
  const first = await titles();
  await page.getByRole("button", { name: "Board", exact: true }).click();
  await expect(page.getByTestId("board")).toBeVisible();
  await page.getByRole("button", { name: "Table", exact: true }).click();
  await expect(page.getByRole("table").first()).toBeVisible();
  expect(await titles()).toEqual(first);
});
