// F-021 T068/T072/T073 (FR-026, CR-F021-03, CR-F021-09): a person's page in the browser. Its Commitments tab lists the commitment
// with its title as a link, status and due date, and an open one past its due date carries the overdue mark; "Open commitments
// only" is on at first and can be turned off; and "Next steps" in the quick-link row opens the tab.
// The pack's overdue commitments have no linked person, so each test links one to COM-OVD-1 on the commitment page first (as the
// lead, through the dialog) and follows the link to the person's page. The pack is reset after each test.
// Written after the screens, so it was not seen to fail first; see the notes.
import { expect, test, type Page } from "@playwright/test";
import { resetRecords } from "./framework-support";
import { laidCommitment, openAs } from "./commitment-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

/** Links a person to the overdue commitment and opens that person's page. Returns the commitment. */
async function openPersonOfOverdueCommitment(page: Page) {
  const commitment = laidCommitment("COM-OVD-1");
  await openAs(page, "lead", `/my-commitments/${commitment.id}`);
  await page.getByRole("button", { name: "Link a person" }).click();
  const dialog = page.getByTestId("commitment-add-person-dialog");
  await dialog.getByLabel("Search people").fill("Synth");
  await dialog.getByRole("button", { name: "Search" }).click();
  await dialog.getByRole("option").first().click();
  await dialog.getByLabel("Role on this commitment").selectOption({ index: 1 });
  await dialog.getByRole("button", { name: "Link person" }).click();
  await page.getByTestId("commitment-linked-person").getByRole("link").first().click();
  await expect(page.getByTestId("person-page")).toBeVisible();
  return commitment;
}

test("fr_026 the Commitments tab lists the commitment as a link with its status, due date and overdue mark", async ({ page }) => {
  const commitment = await openPersonOfOverdueCommitment(page);
  await page.getByRole("tab", { name: "Commitments" }).click();
  const row = page.getByRole("tabpanel").locator(`[data-linked-id="${commitment.id}"]`);
  await expect(row).toBeVisible();
  await expect(row.getByRole("link", { name: commitment.title })).toHaveAttribute("href", `/my-commitments/${commitment.id}`);
  await expect(row).toContainText("Due");
  await expect(row).toContainText("Overdue");
});

test("fr_026 Open commitments only is on at first and can be turned off", async ({ page }) => {
  const commitment = await openPersonOfOverdueCommitment(page);
  await page.getByRole("tab", { name: "Commitments" }).click();
  const toggle = page.getByRole("tabpanel").getByRole("checkbox", { name: "Open commitments only" });
  await expect(toggle).toBeChecked();
  await expect(page.getByRole("tabpanel").locator(`[data-linked-id="${commitment.id}"]`)).toBeVisible();
  await toggle.uncheck();
  await expect(toggle).not.toBeChecked();
  await expect(page.getByRole("tabpanel").locator(`[data-linked-id="${commitment.id}"]`)).toBeVisible();
});

test("fr_026 Next steps in the quick links opens the Commitments tab", async ({ page }) => {
  const commitment = await openPersonOfOverdueCommitment(page);
  await expect(page.getByRole("tab", { name: "Summary" })).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("quick-link-row").getByRole("button", { name: "Next steps" }).click();
  await expect(page.getByRole("tab", { name: "Commitments" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").locator(`[data-linked-id="${commitment.id}"]`)).toBeVisible();
});
