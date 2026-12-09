// F-018 T060 (TS-27; FR-025, FR-042, CAP-05, CAP-06, CAP-13, CAP-14): "Add notes" with its live count and refusal words,
// the review of a note, and the masked note that can only be dismissed.
import { expect, test, type Page } from "@playwright/test";
import { offerNoMeetings, signInAsCaptureUser, userOf } from "./capture-support";
import { moveTo, resetRecords, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => resetRecords(request));

const WRITER = "CAP-C26-notes-three-qualities";
const NOTE = "Met the depot team.\nThey will send the load profile by the end of the month.";

async function openDialog(page: Page) {
  await offerNoMeetings(page);
  await signInAsCaptureUser(page, userOf(WRITER));
  await moveTo(page, "/capture-inbox");
  await page.getByRole("button", { name: "Add notes" }).click();
  return page.getByRole("dialog", { name: "Add notes" });
}

test("TS-27 the dialog counts as the user types and refuses more than 4,000 characters", async ({ page }) => {
  const dialog = await openDialog(page);
  await expect(dialog.getByText("0 of 4,000")).toBeVisible();
  await dialog.getByLabel("Notes").fill("a".repeat(4_001));
  await expect(dialog.getByText("4,001 of 4,000")).toBeVisible();
  await expect(dialog.getByText("Notes can be up to 4,000 characters.")).toBeVisible();
  // Nothing is cut off and nothing can be sent.
  await expect(dialog.getByLabel("Notes")).toHaveValue("a".repeat(4_001));
  await expect(dialog.getByRole("button", { name: "Add to capture inbox" })).toBeDisabled();
});

test("TS-27 added notes open for review: the text is shown once, in the Notes box", async ({ page }) => {
  const dialog = await openDialog(page);
  await dialog.getByLabel("Notes").fill(NOTE);
  await dialog.getByRole("button", { name: "Add to capture inbox" }).click();
  await expect(dialog).toHaveCount(0);

  const review = page.getByTestId("capture-review");
  await expect(review.getByRole("heading", { level: 2, name: "Pasted notes" })).toBeVisible();
  await expect(review.getByText(/^Notes added \d{1,2} [A-Z][a-z]{2} 2026$/)).toBeVisible();
  const original = review.getByRole("region", { name: "Your notes" });
  await expect(original).toContainText("Your notes are in the Notes box of the record, where you can change them.");
  await expect(original).not.toContainText("They will send the load profile");
  const form = review.getByRole("region", { name: "Review record" });
  await expect(form.getByLabel("Title (Required)")).toHaveValue("");
  await expect(form.getByLabel("Type (Required)")).toHaveValue("");
  await expect(form.getByRole("textbox", { name: "Notes", exact: true })).toHaveValue(NOTE);
  await expect(review.getByRole("button", { name: "Confirm and save" })).toBeVisible();
});

test("TS-27 a refusal is said in the dialog and the words typed are kept", async ({ page }) => {
  await page.route("**/api/v1/capture/notes", (route) => route.fulfill({
    status: 403, contentType: "application/problem+json",
    json: { type: "urn:srih:problem:not_allowed", title: "Not allowed", status: 403, field: "notes_not_allowed", detail: "Your role cannot add notes." },
  }));
  const dialog = await openDialog(page);
  await dialog.getByLabel("Notes").fill(NOTE);
  await dialog.getByRole("button", { name: "Add to capture inbox" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Your role cannot add notes.");
  await expect(dialog.getByLabel("Notes")).toHaveValue(NOTE);
});

test("TS-27 a masked note says why and offers no confirm", async ({ page }) => {
  await page.route("**/api/v1/capture/items/*/review", async (route) => {
    const reply = await route.fetch();
    const review = await reply.json() as { marks: string[] };
    await route.fulfill({ response: reply, json: { ...review, noteText: null, canConfirm: false, marks: [...review.marks, "note_masked"] } });
  });
  const dialog = await openDialog(page);
  await dialog.getByLabel("Notes").fill(NOTE);
  await dialog.getByRole("button", { name: "Add to capture inbox" }).click();

  const review = page.getByTestId("capture-review");
  await expect(review.getByText("Your role cannot see these notes, so this item can only be dismissed.")).toBeVisible();
  await expect(review.getByRole("region", { name: "Your notes" })).toContainText("Notes hidden");
  await expect(review.getByRole("button", { name: "Confirm and save" })).toHaveCount(0);
  await expect(review.getByRole("button", { name: "Discard" })).toBeVisible();
  await expect(review.getByTestId("capture-action-bar")).not.toContainText("Nothing is saved until you confirm");
});
