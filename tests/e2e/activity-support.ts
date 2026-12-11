// F-035: what the activity browser specs share. Test-only.
import type { Locator, Page } from "@playwright/test";

/**
 * Waits until `ready` shows, pressing the page's own "Try again" when a read failed. Why: a spec that ends on a records fault
 * leaves the record-store connector backing off for a while, so the first page the next spec opens can say "Something went wrong";
 * a person would press "Try again", and so does this.
 */
export async function untilReadable(page: Page, ready: Locator, seconds = 60): Promise<void> {
  const tryAgain = page.getByRole("button", { name: "Try again" });
  const stopAt = Date.now() + seconds * 1_000;
  while (Date.now() < stopAt) {
    if (await ready.first().isVisible()) return;
    if (await tryAgain.first().isVisible()) { await tryAgain.first().click(); }
    await page.waitForTimeout(1_000);
  }
  await ready.first().waitFor({ timeout: 1_000 });
}
