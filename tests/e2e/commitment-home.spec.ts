// F-021 T075 (TS-29; FR-031, F-051 FR-040, FR-041): what Home shows about the user's own commitments, in the started web app. The hero
// line, the "Due soon" card and the tile all come from the one summary door, so each spec reads the reply the page was given and
// checks what is drawn against it (the numbers against the key are proved by tests/system/commitment-home.test.ts).
// Written after the screens, so it was not seen to fail first; see the notes.
import { expect, test, type Page } from "@playwright/test";
import { resetRecords, showAllHomeEntries } from "./framework-support";
import { openAs } from "./commitment-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => { await resetRecords(request); });

interface Summary {
  mayOpenList: boolean;
  dueThisWeek: number;
  dueSoonTotal: number;
  dueSoon: Array<{ id: string; title: string; dueState: "overdue" | "due-soon" | "none" }>;
}

const card = (page: Page) => page.getByRole("region", { name: "Due soon" });

/** Opens Home and returns what the summary door answered with. */
async function openHome(page: Page, profile: string): Promise<Summary> {
  const reply = page.waitForResponse((response) => response.url().includes("/api/v1/commitments/mine/summary"));
  await openAs(page, profile, "/");
  return await (await reply).json() as Summary;
}

test("fr_031 the hero line says the week's count, and the card lists the rows overdue first, each with its word", async ({ page }) => {
  const summary = await openHome(page, "lead");
  expect(summary.dueThisWeek).toBeGreaterThan(0);
  const words = `${summary.dueThisWeek} ${summary.dueThisWeek === 1 ? "commitment" : "commitments"} due this week`;
  await expect(page.getByTestId("home-hero-line")).toHaveText(words);

  expect(summary.dueSoon.length).toBeGreaterThan(0);
  const entries = await showAllHomeEntries(card(page));
  await expect(entries).toHaveCount(summary.dueSoon.length);
  for (const [index, row] of summary.dueSoon.entries()) {
    const item = entries.nth(index);
    await expect(item).toContainText(row.title);
    await expect(item.locator(row.dueState === "overdue" ? ".status-pill-overdue" : ".home-status")).toHaveText(row.dueState === "overdue" ? "Overdue" : "Due soon");
    await expect(item.locator(".kind-chip")).toHaveText("Commitment");
  }
});

test("fr_031 a row opens the commitment's page", async ({ page }) => {
  const summary = await openHome(page, "lead");
  await card(page).getByRole("link", { name: summary.dueSoon[0].title }).first().click();
  await expect(page).toHaveURL(new RegExp(`/my-commitments/${summary.dueSoon[0].id}`));
  await expect(page.getByTestId("commitment-page")).toBeVisible();
});

test("fr_031 the Check commitments tile shows for a role that may open the list and opens it", async ({ page }) => {
  await openHome(page, "lead");
  await page.getByTestId("home-tile-check-commitments").click();
  await expect(page).toHaveURL(/\/my-commitments$/);
});

test("fr_031 a user with no commitment due this week sees no hero part and the empty state with no count", async ({ page }) => {
  const summary = await openHome(page, "admin");
  expect(summary.mayOpenList === false || summary.dueThisWeek === 0).toBe(true);
  await expect(page.getByTestId("home-hero-line")).toHaveCount(0);
  await expect(card(page)).toContainText("Commitments due in the next 7 days will appear here.");
  // The sentence says "7 days"; nothing else in the card is a number, and no row is drawn.
  await expect(card(page).getByRole("listitem")).toHaveCount(0);
  // The band reads its area, "Commitments", over its title (owner, 15 Dec 2026).
  await expect(card(page)).toHaveText("CommitmentsDue soonCommitments due in the next 7 days will appear here.");
});
