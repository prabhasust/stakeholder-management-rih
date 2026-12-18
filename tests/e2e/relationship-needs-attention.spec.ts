// F-025 T079 (TS-23; FR-016, FR-020, F-051 FR-041, F-051 FR-055, SC-004; Story 5 sc. 4): Home's "Needs your attention" row and the
// full needs-attention list in the started web app.
// - Home's row is the first 5 of the key's list (owned first), each with its reason words and a link; "See all" opens the full list.
// - A user with none sees F-051's own empty sentence and no number.
// - The full list says M-11 when empty and M-12 when a setting is missing.
// - One Home load makes one call to the needs-attention door and no other relationship call, so it writes at most one access-log
//   entry (the entry itself is counted at the door: tests/system/relationship-home-log.test.ts).
// Expected values come from the relationship answer key (default configuration).
import { expect, test, type Page } from "@playwright/test";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { moveTo, showAllHomeEntries } from "./framework-support";
import { relationshipKey, expectedOf, holders, nonHolders, openAs } from "./relationship-support";

test.use({ viewport: { width: 1280, height: 900 } });

const ROW_SIZE = 5;
const REASON = /^(Relationship status (Strong|Steady|Cooling|At risk|Not assessed)|No interaction for \d+ days?)$/;

type Items = Array<{ stakeholderId: string; owned: boolean; reasons: string[] }>;

/** The key's whole default-configuration list for each holder (the ASM-VOLUME entries hold whole lists), with the user. */
function listsByUser(): Array<{ user: string; items: Items }> {
  return relationshipKey().entries
    .filter((entry) => entry.caseId === "ASM-VOLUME" && expectedOf(entry).assessmentAccess && holders().includes(entry.seededUser))
    .flatMap((entry) => (expectedOf(entry).needsAttention ?? []).filter((list) => list.configurationId === "default").map((list) => ({ user: entry.seededUser, items: list.items })));
}

/** The "Needs your attention" card of Home: its rows are the ones the other rows' cards do not hold. */
const homeCard = (page: Page) => page.locator("section.theme-card").filter({ has: page.getByRole("heading", { name: "Needs your attention" }) });

test("fr_016 Home's row is the first 5 of the key's list, owned first, each with reason words and a link; See all opens the full list", async ({ page }) => {
  const mine = listsByUser().find((list) => list.items.length > 0)!;
  const calls: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/api/v1/relationships/")) calls.push(new URL(request.url()).pathname); });
  await openAs(page, mine.user, "/");
  const rows = await showAllHomeEntries(homeCard(page));
  await expect(rows.first()).toBeVisible({ timeout: 20_000 });
  const wanted = mine.items.slice(0, ROW_SIZE);
  await expect(rows).toHaveCount(wanted.length);
  const hrefs = await rows.locator("a[href^='/stakeholders/']").evaluateAll((links) => links.map((link) => (link.getAttribute("href") ?? "").split("/").pop()));
  expect(hrefs).toEqual(wanted.map((item) => item.stakeholderId));
  for (const [index, item] of wanted.entries()) {
    const secondary = (await rows.nth(index).innerText()).split("\n").map((line) => line.trim()).filter(Boolean);
    const words = secondary.flatMap((line) => line.split(" · ")).filter((part) => REASON.test(part));
    expect(words.length, `row ${index + 1} reason words`).toBe(item.reasons.length);
  }
  // Owned first: once an item that is not owned appears, no owned item follows.
  const owned = wanted.map((item) => item.owned);
  expect(owned.join()).toBe([...owned].sort((a, b) => Number(b) - Number(a)).join());
  // One Home load makes one call to the door and no other relationship call.
  expect(calls.filter((path) => path.endsWith("/needs-attention"))).toHaveLength(1);
  expect(calls.filter((path) => !path.endsWith("/needs-attention")), "no other relationship read on Home").toEqual([]);
  await page.getByRole("link", { name: "See all" }).first().click();
  await expect(page).toHaveURL(/\/priority-map\/needs-attention$/);
  await expect(page.getByTestId("needs-attention")).toBeVisible();
  // The heading's number is the list's total. The key is worked out at the run day (the system tests fix the clock to it), but the
  // started web app uses the real clock, and for part of each day Canberra is a day ahead of UTC: a stakeholder at the 61-day
  // edge can then be listed that the key does not hold. So the total is the rows on screen, and every key item is among them.
  const heading = page.getByRole("heading", { name: /^Needs attention \(\d+\)$/ });
  await expect(heading).toBeVisible();
  const listed = page.getByTestId("needs-attention-row");
  const total = Number(((await heading.innerText()).match(/\((\d+)\)/) ?? [])[1]);
  expect(total).toBeLessThan(50);
  await expect(listed).toHaveCount(total);
  expect(total).toBeGreaterThanOrEqual(mine.items.length);
  const shownIds = await listed.locator("a[href^='/stakeholders/']").evaluateAll((links) => links.map((link) => (link.getAttribute("href") ?? "").split("/").pop()));
  for (const item of mine.items) expect(shownIds).toContain(item.stakeholderId);
});

test("fr_016 a user with none sees Home's own sentence, no number, and M-11 on the full list", async ({ page }) => {
  const none = listsByUser().find((list) => list.items.length === 0);
  test.skip(none === undefined, "The answer key has no holder with an empty list.");
  await openAs(page, none!.user, "/");
  await expect(page.getByText("Overdue items and records due for review will appear here.")).toBeVisible({ timeout: 20_000 });
  await moveTo(page, "/priority-map/needs-attention");
  await expect(page.getByText(RELATIONSHIP_WORDS.M11)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Needs attention (0)" })).toBeVisible();
});

test("fr_016 the full list says M-12 when a setting is missing, and the Home row shows its sentence, not a number", async ({ page }) => {
  const mine = listsByUser().find((list) => list.items.length > 0)!;
  await page.route("**/api/v1/relationships/needs-attention*", async (route) => {
    const real = await route.fetch().catch(() => undefined);
    if (real === undefined) return;
    const body = await real.json() as Record<string, unknown>;
    await route.fulfill({ response: real, json: { ...body, settingsReady: false, items: [], total: 0 } });
  });
  await openAs(page, mine.user, "/");
  await expect(page.getByText("Overdue items and records due for review will appear here.")).toBeVisible({ timeout: 20_000 });
  await moveTo(page, "/priority-map/needs-attention");
  await expect(page.getByTestId("relationship-settings-missing")).toContainText(RELATIONSHIP_WORDS.M12);
});

test("fr_016 the full list gives the owned stakeholders first, with 'You own this' and the key's reasons", async ({ page }) => {
  const mine = listsByUser().find((list) => list.items.some((item) => item.owned))!;
  await openAs(page, mine.user, "/priority-map/needs-attention");
  const rows = page.getByTestId("needs-attention-row");
  await expect(rows.first()).toBeVisible();
  const shown = Math.min(mine.items.length, await rows.count());
  for (let index = 0; index < shown; index += 1) {
    const expected = mine.items[index];
    await expect(rows.nth(index).getByText("You own this"), `row ${index + 1}`).toHaveCount(expected.owned ? 1 : 0);
    await expect(rows.nth(index).getByRole("list", { name: "Reasons" }).locator("li"), `row ${index + 1}`).toHaveCount(expected.reasons.length);
  }
});

test("fr_016 a person without the profile sees only 'No interaction' reasons", async ({ page }) => {
  await openAs(page, nonHolders()[0], "/priority-map/needs-attention");
  await expect(page.getByTestId("needs-attention")).toBeVisible();
  const reasons = await page.getByRole("list", { name: "Reasons" }).locator("li").allInnerTexts();
  for (const reason of reasons) expect(reason).toMatch(/^No interaction for \d+ days?$/);
});
