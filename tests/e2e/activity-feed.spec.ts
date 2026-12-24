// F-035 T036 (TS-22 feed part, TS-02 navigation part; FR-001, FR-004, FR-005, FR-007, FR-021, FR-022, FR-028, NFR-002, NFR-UX-04,
// FS-SOC-01; Story 1 sc. 1, 2, 5, 6, 7, 8): the activity feed in the started web app. Expected sentences, order and levels come from
// the activity answer key (data/synthetic/answer-key/activity-answer-key.json), never typed here.
// - "Activity feed" is listed under My work and opens the feed.
// - Each card shows the actor (avatar and name, "You", or "System" with no avatar), the UI-04 sentence, the record link, the badge
//   with lock and word, the relative time with the exact Canberra time on hover, focus and as the accessible name, and the trust strip.
// - The chosen filter is stated in words; "Show more" pages with no repeat; the empty state says M-01.
// - No like, reaction, emoji, comment, reply, share, embed, email, post or export control; no header notifications control.
import { expect, test, type Page } from "@playwright/test";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";
import { activityKey, feedEntriesByUser, type KeyItem } from "../support/activity-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const PAGE_SIZE = 20;
const LEVEL_WORD: Record<string, string> = { general: "General", sensitive: "Sensitive", restricted: "Ministerial – restricted" };
const EXACT_TIME = /^\d{1,2} [A-Z][a-z]{2} \d{4}, \d{1,2}:\d{2} (am|pm)$/;

/** The user with the longest `all` feed in the key, and that feed. */
function userWithLongFeed(): { user: string; all: KeyItem[]; entry: { expected: { feeds?: Partial<Record<string, KeyItem[]>> } } } {
  const [user, entry] = [...feedEntriesByUser()].sort(([, one], [, other]) => (other.expected.feeds?.all?.length ?? 0) - (one.expected.feeds?.all?.length ?? 0))[0];
  return { user, all: entry.expected.feeds?.all ?? [], entry };
}

const cards = (page: Page) => page.getByTestId("feed-card");
/**
 * A sentence with the two parts the started web app cannot match to the key's words taken out. The key is worked out at the plan's
 * day T and from the directory's invented names, but the records mock moves every pack date to the day of the run (so a commitment's
 * new due date differs) and the internal-people sync names a hub user from the directory (so a responsible person's name can differ
 * from the key's). The system tests compare ids, order and levels exactly; here the rest of each sentence must still match.
 */
const comparable = (text: string): string => text.replace(/\s+/g, " ").trim()
  .replace(/ made .+ (responsible for|the primary owner of|a secondary owner of) /, " made <person> $1 ")
  .replace(/ removed .+ as (primary owner of|a secondary owner of) /, " removed <person> as $1 ")
  .replace(/ to \d{1,2} [A-Z][a-z]{2} \d{4}$/, " to <date>");
/**
 * Each card's UI-04 sentence. An interaction card (the owner's post card, DEC-F035-COORD-04) shows the interaction in parts, so its sentence is read from the
 * card's accessible name, "<actor>: <sentence>", which holds the same words.
 */
const sentences = (page: Page) => cards(page).evaluateAll((articles) => articles.map((article) => {
  const line = article.querySelector("[data-testid='feed-sentence']");
  if (line !== null) return line.textContent ?? "";
  const label = article.getAttribute("aria-label") ?? "";
  return label.slice(label.indexOf(": ") + 2);
})).then((texts) => texts.map(comparable));
/** The record link of each card: in the sentence of a change-line card, in the "On <record>" line of an interaction card. */
const recordLinks = (page: Page) => page.locator("[data-testid='feed-sentence'] a, [data-testid='feed-interaction-record'] a");
const wordsOf = (items: readonly KeyItem[]): string[] => items.map((item) => comparable(item.words));

/** Signs in and opens the feed by its address. */
async function openFeed(page: Page, user: string): Promise<void> {
  await signInAsSeeded(page, user);
  await moveTo(page, "/feed");
  await expect(page.getByTestId("feed-filter-words")).toBeVisible({ timeout: 20_000 });
}

test("fr_001 the feed opens at /feed with the page title 'Activity feed'", async ({ page }) => {
  const { user } = userWithLongFeed();
  await openFeed(page, user);
  await expect(page.getByRole("heading", { level: 1, name: "Activity feed" })).toBeVisible();
});

// CR-F035-05 A and B (DEC-F035-COORD-01): F-010's contract now allows 16 rows and the item `feed` is listed under My work.
test("fr_001 'Activity feed' is listed under My work and opens the feed", async ({ page }) => {
  const { user } = userWithLongFeed();
  await signInAsSeeded(page, user);
  const group = page.getByRole("navigation").locator("li, div, section").filter({ hasText: "My work" }).first();
  await expect(group.getByRole("link", { name: "Activity feed" }).first()).toBeVisible();
  await page.getByRole("navigation").getByRole("link", { name: "Activity feed" }).first().click();
  await expect(page).toHaveURL(/\/feed$/);
});

test("fr_004 the first page shows the key's sentences in the key's order, each with its record link, badge and trust strip", async ({ page }) => {
  const { user, all } = userWithLongFeed();
  await openFeed(page, user);
  await expect(cards(page)).toHaveCount(PAGE_SIZE, { timeout: 20_000 });
  expect(await sentences(page)).toEqual(wordsOf(all.slice(0, PAGE_SIZE)));
  const hrefs = await recordLinks(page).evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toEqual(all.slice(0, PAGE_SIZE).map((item) => item.link));
  for (const [index, item] of all.slice(0, PAGE_SIZE).entries()) {
    const card = cards(page).nth(index);
    // The badge: a lock icon and the level's word, in the meta line (UI-03 item 3).
    await expect(card.locator(".feed-meta .chip")).toHaveText(LEVEL_WORD[item.badge]);
    await expect(card.locator(".feed-meta .chip svg").first()).toBeVisible();
    await expect(card.getByRole("region", { name: "About this record" })).toBeVisible();
  }
});

test("fr_004 each time is relative words, with the exact Canberra time as its title, its accessible name and shown on focus", async ({ page }) => {
  const { user } = userWithLongFeed();
  await openFeed(page, user);
  const time = page.getByTestId("feed-time").first();
  await expect(time).toBeVisible();
  const exact = (await time.getAttribute("title")) ?? "";
  expect(exact).toMatch(EXACT_TIME);
  await expect(time).toHaveAttribute("aria-label", exact);
  await expect(time).toHaveAttribute("datetime", /\d{4}-\d{2}-\d{2}T/);
  expect(await time.innerText()).toMatch(/ago$|^just now$/);
  await time.focus();
  await expect(time).toBeFocused();
  expect(await time.evaluate((element) => getComputedStyle(element, "::after").content)).toContain(exact);
});

test("fr_028 a system entry is 'System' with no avatar, on its own surface and with its own icon", async ({ page }) => {
  const system = [...feedEntriesByUser()].find(([, entry]) => (entry.expected.feeds?.all ?? []).slice(0, PAGE_SIZE).some((item) => item.systemEntry));
  expect(system, "the key has a user whose first page holds a system entry").toBeDefined();
  await openFeed(page, system![0]);
  const systemCard = page.locator("[data-testid='feed-card'][data-system='true']").first();
  await expect(systemCard).toBeVisible();
  await expect(systemCard.getByTestId("feed-actor")).toHaveText("System");
  await expect(systemCard.getByTestId("avatar")).toHaveCount(0);
  await expect(systemCard.getByTestId("feed-actor").locator("svg")).toBeVisible();
});

test("fr_007 an item of the user's own change is 'You' with no avatar and no Noted control", async ({ page }) => {
  const own = [...feedEntriesByUser()].find(([, entry]) => (entry.expected.feeds?.all ?? []).slice(0, PAGE_SIZE).some((item) => item.words.startsWith("You ") && item.itemKind !== "mention"));
  expect(own, "the key has a user whose first page holds their own change").toBeDefined();
  await openFeed(page, own![0]);
  const youCard = cards(page).filter({ has: page.getByTestId("feed-actor").filter({ hasText: /^You$/ }) }).first();
  await expect(youCard).toBeVisible();
  await expect(youCard.getByTestId("avatar")).toHaveCount(0);
  // FR-007: no "Noted" control on the user's own change.
  await expect(youCard.getByRole("button", { name: /noted/i })).toHaveCount(0);
});

test("fr_005 each filter states itself in words and shows the key's feed; 'Show more' pages with no repeat", async ({ page }) => {
  const { user, entry } = userWithLongFeed();
  await openFeed(page, user);
  await expect(page.getByTestId("feed-filter-words")).toHaveText(/Showing changes to records you follow or own/);
  // "Show more": the whole of `all`, 20 at a time, no item twice.
  const all = entry.expected.feeds?.all ?? [];
  await expect(cards(page)).toHaveCount(PAGE_SIZE, { timeout: 20_000 });
  while (await page.getByRole("button", { name: "Show more" }).isVisible()) {
    const before = await cards(page).count();
    await page.getByRole("button", { name: "Show more" }).click();
    await expect.poll(() => cards(page).count(), { timeout: 20_000 }).toBeGreaterThan(before);
  }
  const shown = await sentences(page);
  expect(shown).toEqual(wordsOf(all));
  const links = await recordLinks(page).evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));
  expect(links.length).toBe(all.length);
  // Each filter: the words say which, and the cards are the key's first page for it.
  for (const [label, filter, words] of [["Mine", "owned", /records you own/], ["Following", "followed", /records you follow/], ["Mentions", "mentioned", /mentions of you/]] as const) {
    // The filter pills only: a card's own "Following" control (F-035 T049) has the same name as the pill.
    await page.locator("button.filter-pill", { hasText: new RegExp(`^${label}$`) }).click();
    await expect(page.getByTestId("feed-filter-words")).toHaveText(words);
    const expected = (entry.expected.feeds?.[filter] ?? []).slice(0, PAGE_SIZE);
    if (expected.length === 0) await expect(page.getByTestId("feed-empty")).toBeVisible();
    else await expect.poll(() => sentences(page), { timeout: 20_000 }).toEqual(wordsOf(expected));
  }
});

test("fr_001 a user with nothing to show sees the empty state (M-01) with a link to find a stakeholder", async ({ page }) => {
  const named = new Set(activityKey().entries.map((entry) => resolveSeededUserId(entry.seededUser)));
  const outsider = seededUsers().find((user) => !named.has(user.hubUserId) && user.roles.some((role) => ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"].includes(role)));
  expect(outsider, "a seeded user with a business role that the key does not name").toBeDefined();
  await openFeed(page, outsider!.hubUserId);
  await expect(page.getByTestId("feed-empty")).toContainText("Nothing has changed on the records you follow or own in the last 30 days.");
  await expect(page.getByRole("link", { name: "Find a stakeholder to follow" })).toBeVisible();
});

test("fr_021 no like, reaction, emoji, comment, reply, share, embed, email, post or export control, and no notifications control of the feed's own", async ({ page }) => {
  const { user } = userWithLongFeed();
  await openFeed(page, user);
  await expect(cards(page).first()).toBeVisible();
  const forbidden = /^(like|react|reaction|emoji|comment|reply|share|embed|email|post|export)\b/i;
  const names = await page.getByTestId("feed-list").getByRole("button").evaluateAll((buttons) => buttons.map((button) => (button.getAttribute("aria-label") ?? button.textContent ?? "").trim()));
  expect(names.filter((name) => forbidden.test(name))).toEqual([]);
  // F-032 since added its own notifications control to the header; the feed itself still has none.
  await expect(page.getByRole("main").getByRole("button", { name: /notification/i })).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link", { name: /notification/i })).toHaveCount(0);
});
