// F-014 browser specs: what the register specs share. The stakeholder list shows a page at a time, so a record is
// looked for page by page with **Next**, never assumed to be on page 1.
import { expect, type Locator, type Page } from "@playwright/test";
import { seededUsers } from "../../data/synthetic/seeded-users";

/**
 * Chooses the Team a new record is created in on a create form: the seeded user's first team scope, one they may
 * create in. The form has no default (T019: the screen cannot know the user's teams), and never says "scope".
 */
export async function chooseTeam(form: Locator, hubUserId: string): Promise<void> {
  const scope = seededUsers().find((user) => user.hubUserId === hubUserId)?.scopes.find((candidate) => candidate === "network" || candidate === "retail-facing");
  if (scope === undefined) throw new Error(`Seeded user ${hubUserId} holds no team scope to create in.`);
  await form.getByLabel(/^Team/).selectOption(scope);
}

/** Waits until the list shows its cards, its empty state or its error. */
export async function waitForStakeholders(page: Page): Promise<void> {
  const list = page.getByTestId("stakeholder-list");
  // 20 s, not the default 5: the page sends five list calls at once and the backend answers them in turn; for a holder each one
  // now also reads the page's relationship statuses (F-025, about 0.5 s a call), so the first cards can land after 5 s.
  await expect(list.locator("[data-stakeholder-id]").first().or(list.getByTestId("empty-state")).or(list.getByRole("alert"))).toBeVisible({ timeout: 20_000 });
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
