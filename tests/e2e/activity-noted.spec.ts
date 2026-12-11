// F-035 T063 (TS-22 noted part; FR-019, FR-020, FR-021, NFR-002, Story 5 sc. 1, 2, 6): the "Noted" toggle on a feed item in the started
// web app. It is a button with `aria-pressed` and the word "Noted"; pressing it flips the state and pressing again flips it back; the
// card holds no like, reaction, comment, reply, share or export control. The people the seed gives a feed are found by looking: the
// first seeded user whose feed has an item with a Noted toggle is used, so no name is typed here.
import { expect, test, type Page } from "@playwright/test";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { moveTo, setRecordsFault, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });
// Only the fault is cleared: a records reset would remove the synced colleagues the other activity specs need.
test.afterEach(async ({ request }) => { await setRecordsFault(request, "none"); });

const FEED_SETTLED = "[data-testid='feed-list'], [data-testid='feed-empty']";

/** Signs in the first seeded user whose feed shows a Noted toggle, and leaves the page on the feed. */
async function aFeedWithANotedToggle(page: Page): Promise<void> {
  for (const user of seededUsers()) {
    await signInAsSeeded(page, user.hubUserId);
    await moveTo(page, "/feed");
    await page.locator(FEED_SETTLED).first().waitFor({ timeout: 20_000 });
    if (await page.getByTestId("noted-toggle").count() > 0) return;
  }
  throw new Error("No seeded user has a feed item that can be marked Noted.");
}

test("fr_019 Noted is a pressed-state button that flips on and flips back", async ({ page }) => {
  await aFeedWithANotedToggle(page);
  const toggle = page.getByTestId("noted-toggle").first();
  const before = await toggle.getAttribute("aria-pressed");
  expect(["true", "false"]).toContain(before);
  await expect(toggle).toHaveText(/Noted/);
  const after = before === "true" ? "false" : "true";
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", after, { timeout: 20_000 });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", before as string, { timeout: 20_000 });
});

test("fr_021 a feed card has no like, reaction, comment, reply, share or export control", async ({ page }) => {
  await aFeedWithANotedToggle(page);
  const card = page.getByTestId("feed-card").first();
  await expect(card.getByRole("button", { name: /\b(like|react|reaction|emoji|comment|reply|share|export|embed|email|post)\b/i })).toHaveCount(0);
  await expect(card.getByRole("link", { name: /\b(like|react|comment|reply|share|export)\b/i })).toHaveCount(0);
});

test("fr_020 when the save fails the toggle returns to its earlier state and says so", async ({ page, request }) => {
  await aFeedWithANotedToggle(page);
  const toggle = page.getByTestId("noted-toggle").first();
  const before = await toggle.getAttribute("aria-pressed");
  await setRecordsFault(request, "down");
  await toggle.click();
  await expect(page.getByTestId("noted-problem").first()).toBeVisible({ timeout: 20_000 });
  await expect(toggle).toHaveAttribute("aria-pressed", before as string);
});
