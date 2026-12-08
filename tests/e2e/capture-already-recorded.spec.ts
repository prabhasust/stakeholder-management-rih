// F-018 T050, T051 (CAP-11, CAP-11b; FR-020): what the second attendee of a meeting sees once a colleague has recorded
// it, from the pack's two seeded meetings.
import { expect, test, type Page } from "@playwright/test";
import { offerNoMeetings, userOf } from "./capture-support";
import { moveTo, resetRecords, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => resetRecords(request));

/** Signs the second attendee in and opens their waiting item with this title. */
async function openAsSecondAttendee(page: Page, title: string): Promise<void> {
  await offerNoMeetings(page);
  await signInAsSeeded(page, userOf("CAP-C16-two-opted-in-first-links-everyone", 1));
  await moveTo(page, "/capture-inbox");
  await page.getByRole("option").filter({ hasText: title }).click();
}

test("CAP-11 an item whose meeting is recorded with everyone closes and links to the interaction", async ({ page }) => {
  await openAsSecondAttendee(page, "Household program coordination");
  const review = page.getByTestId("capture-review");

  await expect(review.getByText(/^Already recorded\. .+ saved this as an interaction\.$/)).toBeVisible();
  await expect(review.getByRole("link", { name: "Open the interaction" })).toBeVisible();
  await expect(review.getByRole("button", { name: "Confirm and save" })).toHaveCount(0);
  await expect(review.getByTestId("status-pill")).toHaveCount(0);
  // It is no longer waiting, so it leaves the list; the answer stays on screen.
  await expect(page.getByRole("option").filter({ hasText: "Household program coordination" })).toHaveCount(0);
});

test("CAP-11b an item whose meeting is recorded without someone says who to ask and offers only Discard", async ({ page }) => {
  await openAsSecondAttendee(page, "Hardship program design review");
  const review = page.getByTestId("capture-review");

  await expect(review.getByText(/^Already recorded by .+\. Ask them to add you\. You can dismiss this item\.$/)).toBeVisible();
  await expect(review.getByRole("button", { name: "Confirm and save" })).toHaveCount(0);
  await expect(review.getByRole("button", { name: /^(Discard|Dismiss)$/ })).toBeVisible();
});
