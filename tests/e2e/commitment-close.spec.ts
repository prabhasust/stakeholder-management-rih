// F-021 T045 (FR-008, FR-011, FR-020, FR-030): closing, cancelling, reopening, removing and restoring in the browser. Done asks for the
// closure note and saves nothing without it, Cancelled asks for the reason, reopen leaves the note field empty, and remove and
// restore show only to a role whose right allows them. Written after the screens, so not seen to fail first; see the notes.
import { expect, test } from "@playwright/test";
import { resetRecords } from "./framework-support";
import { laidCommitment, openAs } from "./commitment-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const pageOf = (caseId: string) => `/my-commitments/${laidCommitment(caseId).id}`;
const MORE = "More actions";

async function chooseMore(page: Parameters<typeof openAs>[0], name: string) {
  await page.getByRole("button", { name: MORE }).click();
  await page.getByRole("menuitem", { name }).click();
}

test("fr_008 Done asks for the closure note and sends nothing without it", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-DUE-P8"));
  let sent = 0;
  await page.route("**/api/v1/commitments/*/status", (route) => { sent += 1; return route.continue(); });
  await page.getByRole("button", { name: "Mark as done" }).click();
  const dialog = page.getByTestId("commitment-close-dialog");
  await dialog.getByRole("button", { name: "Mark as done" }).click();
  await expect(dialog.getByTestId("save-problem")).toContainText("Add a closure note");
  expect(sent).toBe(0);
  await dialog.getByLabel(/^Closure note/).fill("Sent the timetable.");
  await dialog.getByRole("button", { name: "Mark as done" }).click();
  await expect(page.getByTestId("commitment-outcome")).toContainText("Marked as Done.");
  await expect(page.getByTestId("commitment-details-card")).toContainText("Sent the timetable.");
});

test("fr_008 Cancelled asks for the reason, which is kept as the note", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-DUE-P8"));
  await chooseMore(page, "Cancel commitment");
  const dialog = page.getByTestId("commitment-cancel-dialog");
  await dialog.getByRole("button", { name: "Cancel commitment" }).click();
  await expect(dialog.getByTestId("save-problem")).toContainText("Add a reason for cancelling");
  await dialog.getByLabel(/^Reason for cancelling/).fill("No longer needed.");
  await dialog.getByRole("button", { name: "Cancel commitment" }).click();
  await expect(page.getByTestId("commitment-outcome")).toContainText("Cancelled.");
  await expect(page.getByTestId("commitment-details-card")).toContainText("No longer needed.");
});

test("fr_008 reopening a closed commitment makes it Open again", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-DUE-P8"));
  await page.getByRole("button", { name: "Mark as done" }).click();
  const dialog = page.getByTestId("commitment-close-dialog");
  await dialog.getByLabel(/^Closure note/).fill("Done for now.");
  await dialog.getByRole("button", { name: "Mark as done" }).click();
  await expect(page.getByTestId("commitment-outcome")).toContainText("Marked as Done.");
  await page.getByRole("button", { name: "Reopen" }).click();
  await expect(page.getByTestId("commitment-outcome")).toContainText("Reopened.");
  await expect(page.getByTestId("work-highlights")).toContainText("Open");
  await expect(page.getByTestId("commitment-details-card")).not.toContainText("Done for now.");
});

test("fr_011 an S&E lead soft deletes and restores; the removed banner says which", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-DUE-P7"));
  await chooseMore(page, "Soft delete");
  await page.getByTestId("commitment-remove-dialog").getByRole("button", { name: "Soft delete" }).click();
  await expect(page.getByTestId("commitment-removed-banner")).toContainText("soft deleted");
  // A removed commitment's one action is Restore, so it is the page's main button.
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByTestId("commitment-outcome")).toContainText("Restored.");
  await expect(page.getByTestId("commitment-removed-banner")).toHaveCount(0);
});

test("fs_acc_02 remove and restore show only to a role whose right allows them", async ({ page }) => {
  await openAs(page, "execFull", pageOf("COM-DUE-P7"));
  await expect(page.getByTestId("commitment-page")).toBeVisible();
  await expect(page.getByRole("button", { name: MORE })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mark as done" })).toHaveCount(0);
});
