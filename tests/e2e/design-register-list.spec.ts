// F-051 T039 (TS-12; FR-043, FR-056; design-system.md 9): the list's selection, detail panel and states against the
// real backend in simulated mode. What each seeded user may see in the list is already checked against the register
// answer key by register-list-and-pages.spec.ts; here the panel and the count must agree with that same list.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { moveTo, signInAsSeeded } from "./framework-support";
import { waitForStakeholders } from "./register-support";

interface KeyEntry { caseId: string; seededUser: string; tree?: unknown }
const entries = (JSON.parse(readFileSync("data/synthetic/answer-key/register-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
/** One of each seeded user the register answer key uses. */
const SEEDED_USERS = [...new Set(entries.map((entry) => entry.seededUser))];
const USER = entries.find((entry) => entry.caseId === "REG-1-1" && entry.tree)!.seededUser;

const list = (page: Page) => page.getByTestId("stakeholder-list");
const rows = (page: Page) => list(page).locator("[data-stakeholder-id]");
const panel = (page: Page) => page.getByTestId("detail-panel");

async function openList(page: Page, user: string): Promise<void> {
  await signInAsSeeded(page, user);
  await moveTo(page, "/stakeholders");
  await waitForStakeholders(page);
}

for (const user of SEEDED_USERS) {
  test(`the panel shows the chosen record, and the count matches the rows, for ${user}`, async ({ page }) => {
    await openList(page, user);
    const shown = await rows(page).count();
    test.skip(shown === 0, "This user can open no stakeholder, so there is nothing to select.");
    await expect(list(page).getByTestId("result-count")).toHaveText(new RegExp(`^(More than )?${shown} stakeholders?$`));
    const first = rows(page).first();
    const name = await first.getByRole("link").innerText();
    await first.locator("td").first().click();
    await expect(first).toHaveAttribute("aria-selected", "true");
    await expect(panel(page).getByRole("heading", { name })).toBeVisible();
    await expect(panel(page).getByRole("region", { name: "About this record" })).toBeVisible();
    await expect(panel(page).getByRole("button", { name: "Open full record" })).toBeVisible();
  });
}

for (const [width, place] of [[1440, "beside the list"], [1024, "over the list from the right"], [390, "as a full screen"]] as const) {
  test(`at ${width} pixels the panel is ${place}, and Escape returns to the row`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openList(page, USER);
    const first = rows(page).first();
    await first.focus();
    await page.keyboard.press("Enter");
    await expect(panel(page).getByRole("button", { name: "Open full record" })).toBeVisible();
    const box = (await panel(page).boundingBox())!;
    const dialog = await panel(page).evaluate((element) => element.tagName === "DIALOG");
    expect(dialog).toBe(width < 1280);
    if (width === 390) expect(box.width).toBe(390);
    else expect(box.x).toBeGreaterThan(width / 2);
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect(first).toBeFocused();
  });
}

test("a filter chip and Clear filters bring the whole list back", async ({ page }) => {
  await openList(page, USER);
  const all = await list(page).getByTestId("result-count").innerText();
  await list(page).getByLabel("Filter by status").selectOption("left");
  await expect(list(page).getByRole("button", { name: /Status: Left/ })).toBeVisible();
  await list(page).getByRole("button", { name: "Clear filters" }).first().click();
  await expect(list(page).getByTestId("result-count")).toHaveText(all);
});

test("a search with no match says so and offers Clear filters", async ({ page }) => {
  await openList(page, USER);
  await list(page).getByRole("searchbox").fill("zzzz no such name");
  await list(page).getByRole("button", { name: "Search", exact: true }).click();
  await expect(list(page).getByTestId("empty-state")).toHaveText("No stakeholders match these filters");
  await list(page).getByRole("button", { name: "Clear filters" }).click();
  await expect(rows(page).first()).toBeVisible();
});
