// What F-016's browser specs share. Test material only.
import type { Page } from "@playwright/test";

/** Chooses a record page's "Interactions" tab, where the history is (design-system.md 12.1). */
export async function openInteractionsTab(page: Page): Promise<void> {
  await page.getByRole("tab", { name: "Interactions" }).click();
}
