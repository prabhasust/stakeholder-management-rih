// F-014 browser specs: what the register specs share. The stakeholder list shows a page at a time, so a record is
// looked for page by page with **Next**, never assumed to be on page 1.
import { expect, type Locator, type Page } from "@playwright/test";

/** Waits until the list shows its cards, its empty state or its error. */
export async function waitForStakeholders(page: Page): Promise<void> {
  const list = page.getByTestId("stakeholder-list");
  await expect(list.locator("[data-stakeholder-id]").first().or(list.getByTestId("empty-state")).or(list.getByRole("alert"))).toBeVisible();
}

/** The card or row of one record in the list as it is shown now, turning pages until it appears (at most 20). */
export async function findStakeholder(page: Page, id: string): Promise<Locator> {
  const list = page.getByTestId("stakeholder-list");
  const item = list.locator(`[data-stakeholder-id="${id}"]`);
  for (let turn = 0; turn < 20; turn += 1) {
    await waitForStakeholders(page);
    if (await item.count() > 0) return item;
    const next = list.getByRole("button", { name: "Next", exact: true });
    if (await next.count() === 0) break;
    await next.click();
  }
  return item;
}

/** Goes back to page 1 of the list, so the next look starts from the top. */
export async function backToFirstPage(page: Page): Promise<void> {
  const previous = page.getByTestId("stakeholder-list").getByRole("button", { name: "Previous", exact: true });
  while (await previous.count() > 0) {
    await previous.click();
    await waitForStakeholders(page);
  }
}
