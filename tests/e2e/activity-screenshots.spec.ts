// F-035 T073 (TS-26; FR-027, NFR-UX-07, SC-010): the pictures for the code gate (constitution P21), taken as a person sees each
// screen on the started system, at 1440 × 900 and 390 × 844. Light for every state; the feed page loaded state also in dark and
// contrast (FR-027). Run with `npm run test:e2e:shots-activity`; without it every test here is skipped, so a normal run writes
// nothing. Users and records come from the activity answer key and the seed, never typed here. Synthetic data only.
import { mkdirSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { feedEntriesByUser } from "../support/activity-doors";
import { untilReadable } from "./activity-support";
import { VALUE_SETS, waitUntilLoaded, type ValueSet } from "./design-screens";
import { moveTo, readerOf, seedRows, signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown } from "./support";

const folder = "specs/035-activity-feed-and-light/evidence";
const SIZES = [{ name: "1440", width: 1440, height: 900 }, { name: "390", width: 390, height: 844 }] as const;

test.skip(process.env.ACTIVITY_SHOTS !== "1", "Set ACTIVITY_SHOTS=1 to take the F-035 pictures.");
test.use({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
test.beforeAll(() => mkdirSync(folder, { recursive: true }));

/** The user whose key feed is longest (more than one page), and one whose key feed is empty when the key has one. */
const feedUsers = () => [...feedEntriesByUser()].map(([user, entry]) => ({ user, count: entry.expected.feeds?.all?.length ?? 0 }));
const busyUser = () => feedUsers().sort((a, b) => b.count - a.count)[0].user;
const quietUser = () => feedUsers().find((candidate) => candidate.count === 0)?.user;

/** An organisation and a user who may open it, from the seed and F-006's access key. */
function anOrganisationAndReader(): { user: string; id: string } {
  for (const row of seedRows("accounts")) {
    const id = String(row.accountid);
    const user = readerOf(id);
    if (user !== undefined) return { user, id };
  }
  throw new Error("No seeded organisation has a reader.");
}

/** Light is the ordinary browser frame; dark and contrast come from the Teams theme value (F-010 FR-028). */
async function signIn(page: Page, user: string, set: ValueSet = "light"): Promise<void> {
  await page.goto(set === "light" ? "/" : `/?host=teams&theme=${set}`);
  await signInAsSeeded(page, user);
  await acceptPrivacyNoticeIfShown(page);
}

/** What is shown now, at both sizes, once the loading bars have gone. */
async function shoot(page: Page, name: string, show?: Locator): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await waitUntilLoaded(page);
    await page.waitForTimeout(500);
    await page.mouse.move(0, 0);
    await show?.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await page.screenshot({ path: `${folder}/${name}-${size.name}.png`, animations: "disabled" });
  }
  await page.setViewportSize({ width: SIZES[0].width, height: SIZES[0].height });
}

for (const set of VALUE_SETS) {
  test(`feed page loaded, ${set}`, async ({ page }) => {
    await signIn(page, busyUser(), set);
    await moveTo(page, "/feed");
    await expect(page.getByTestId("feed-card").first()).toBeVisible({ timeout: 20_000 });
    await shoot(page, `feed-loaded-${set}`);
  });
}

/** The user whose key feed shows a new confirmed interaction earliest, so its interaction card (the post card) is on the first page. */
function interactionCardUser(): string {
  const withPost = [...feedEntriesByUser()]
    .map(([user, entry]) => ({ user, at: (entry.expected.feeds?.all ?? []).findIndex((item) => / recorded an? .+ with /.test(item.words)) }))
    .filter((candidate) => candidate.at >= 0)
    .sort((one, other) => one.at - other.at);
  if (withPost.length === 0) throw new Error("The activity key holds no new confirmed interaction.");
  return withPost[0].user;
}

// DEC-F035-COORD-04: the post card of a new confirmed interaction, in each value set, scrolled into view.
for (const set of VALUE_SETS) {
  test(`feed interaction card (post card), ${set}`, async ({ page }) => {
    await signIn(page, interactionCardUser(), set);
    await moveTo(page, "/feed");
    const card = page.locator("[data-testid='feed-card'][data-variant='interaction']").first();
    await expect(card).toBeVisible({ timeout: 20_000 });
    await shoot(page, `feed-interaction-card-${set}`, card);
  });
}

test("feed with a filter chosen, stated in words", async ({ page }) => {
  await signIn(page, busyUser());
  await moveTo(page, "/feed");
  await expect(page.getByTestId("feed-card").first()).toBeVisible({ timeout: 20_000 });
  // The filter pills only: a card's own "Following" control has the same name as a pill.
  await page.locator("button.filter-pill", { hasText: /^Mine$/ }).click();
  await expect(page.getByTestId("feed-filter-words")).toHaveText(/records you own/);
  await shoot(page, "feed-filter-chosen");
});

const FEED_DOOR = "**/api/v1/activity/feed?*";

test("feed empty (M-01)", async ({ page }) => {
  const user = quietUser();
  await signIn(page, user ?? busyUser());
  // The key holds no user with an empty feed, so the real reply is sent with its list emptied: every other field is the backend's.
  if (user === undefined) {
    await page.route(FEED_DOOR, async (route) => {
      const reply = await route.fetch();
      await route.fulfill({ response: reply, json: { ...(await reply.json()), items: [], nextCursor: null } });
    });
  }
  await moveTo(page, "/feed");
  await expect(page.getByTestId("feed-empty")).toBeVisible({ timeout: 20_000 });
  await shoot(page, "feed-empty");
});

test("noted by, as the author of an update sees it", async ({ page }) => {
  await signIn(page, busyUser());
  // The real reply, with one update given a synthetic "noted by" line: the key has no seeded note by a colleague.
  await page.route(FEED_DOOR, async (route) => {
    const reply = await route.fetch();
    const body = await reply.json();
    const update = body.items.find((item: { itemKind: string }) => item.itemKind !== "mention");
    if (update !== undefined) update.notedBy = [{ colleague: { id: "00000000-0000-4000-8000-000000000001", displayName: "Sample Colleague" }, notedOn: "2026-12-01T00:00:00Z" }];
    await route.fulfill({ response: reply, json: body });
  });
  await moveTo(page, "/feed");
  const notedBy = page.getByTestId("noted-by").first();
  await expect(notedBy).toBeVisible({ timeout: 20_000 });
  await shoot(page, "noted-by-author", notedBy);
});

test("feed error (M-05): the backend does not answer", async ({ page }) => {
  await signIn(page, busyUser());
  await page.route(FEED_DOOR, (route) => route.abort());
  await moveTo(page, "/feed");
  await expect(page.getByText(/The hub is not available right now/)).toBeVisible({ timeout: 20_000 });
  await shoot(page, "feed-error");
});

test("feed busy (M-06): the backend's own limit, 429 with Retry-After", async ({ page }) => {
  await signIn(page, busyUser());
  await page.route(FEED_DOOR, (route) => route.fulfill({
    status: 429, headers: { "Retry-After": "5", "Content-Type": "application/problem+json" },
    body: JSON.stringify({ type: "about:blank", title: "Too many requests", status: 429, code: "too_many_requests" }),
  }));
  await moveTo(page, "/feed");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible({ timeout: 20_000 });
  await shoot(page, "feed-busy");
});

test("feed incomplete (M-08): some records could not be read", async ({ page }) => {
  await signIn(page, busyUser());
  // The real reply, with only its `complete` flag turned off: every other field is what the backend sent.
  await page.route(FEED_DOOR, async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...(await reply.json()), complete: false } });
  });
  await moveTo(page, "/feed");
  await expect(page.getByTestId("feed-incomplete")).toBeVisible({ timeout: 20_000 });
  await shoot(page, "feed-incomplete");
});

test("feed more pages ('Show more')", async ({ page }) => {
  await signIn(page, busyUser());
  await moveTo(page, "/feed");
  const more = page.getByRole("button", { name: "Show more" });
  await expect(more).toBeVisible({ timeout: 20_000 });
  await shoot(page, "feed-show-more", more);
});

test("following list loaded and empty", async ({ page }) => {
  await signIn(page, busyUser());
  await moveTo(page, "/feed/following");
  await expect(page.getByTestId("following-list").or(page.getByTestId("following-empty"))).toBeVisible({ timeout: 20_000 });
  await shoot(page, "following-list");
});

test("noted toggle: not noted, noted, and taken away", async ({ page }) => {
  await signIn(page, busyUser());
  await moveTo(page, "/feed");
  const toggle = page.getByTestId("noted-toggle").first();
  await expect(toggle).toBeVisible({ timeout: 20_000 });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await shoot(page, "noted-toggle-off", toggle);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
  await shoot(page, "noted-toggle-on", toggle);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false", { timeout: 20_000 });
  await shoot(page, "noted-toggle-taken-away", toggle);
});

test("colleague picker with 10 chosen, and the 11th refused (M-09)", async ({ page }) => {
  const { user, id } = anOrganisationAndReader();
  await signIn(page, user);
  await moveTo(page, `/stakeholders/organisations/${id}`);
  await untilReadable(page, page.getByRole("button", { name: /^(Follow|Following)$/ }));
  await page.getByRole("button", { name: "Mention a colleague" }).click();
  const dialog = page.getByTestId("mention-dialog");
  await expect(dialog).toBeVisible();
  const search = dialog.getByRole("combobox");
  const chips = dialog.getByTestId("colleague-chips").locator("li");
  // One search of two letters per colleague, choosing the first one not yet chosen, until ten are chosen. The options are read
  // again for each choice, because the list is redrawn when one is chosen.
  for (const text of ["er", "an", "ar", "en", "on", "in", "el", "ra", "ma", "li", "ri", "ha", "al", "or", "ni", "te", "er", "an", "ar", "en"]) {
    if (await chips.count() >= 10) break;
    await search.fill(text);
    await dialog.getByRole("option").first().waitFor({ timeout: 10_000 }).catch(() => undefined);
    const chosen = await chips.allInnerTexts();
    const names = (await dialog.getByRole("option").allInnerTexts()).map((name) => name.trim());
    const next = names.find((name) => !chosen.some((chip) => chip.includes(name)));
    if (next !== undefined) await dialog.getByRole("option", { name: next }).first().click();
  }
  expect(await chips.count(), "the seed gives at least ten colleagues to choose").toBe(10);
  await search.fill("er");
  await dialog.getByRole("option").first().click();
  await expect(dialog.getByTestId("colleague-too-many")).toBeVisible();
  await shoot(page, "colleague-picker-ten-chosen");
});

test("record activity tab, follow control and picker", async ({ page }) => {
  const { user, id } = anOrganisationAndReader();
  await signIn(page, user);
  await moveTo(page, `/stakeholders/organisations/${id}`);
  const follow = page.getByRole("button", { name: /^(Follow|Following)$/ });
  await untilReadable(page, follow);
  await shoot(page, "follow-control");
  await page.getByRole("tab", { name: "Activity" }).click();
  await expect(page.getByTestId("record-activity")).toBeVisible({ timeout: 20_000 });
  await shoot(page, "record-activity");
  await page.getByRole("button", { name: "Mention a colleague" }).click();
  await expect(page.getByTestId("mention-dialog")).toBeVisible();
  await page.getByTestId("mention-dialog").getByRole("combobox").fill("er"); // the search takes 2 to 100 characters
  await shoot(page, "colleague-picker-open");
});

test("colleague picker: one colleague could not be reached (not sent)", async ({ page }) => {
  const { user, id } = anOrganisationAndReader();
  await signIn(page, user);
  await moveTo(page, `/stakeholders/organisations/${id}`);
  await untilReadable(page, page.getByRole("button", { name: /^(Follow|Following)$/ }));
  await page.getByRole("button", { name: "Mention a colleague" }).click();
  const dialog = page.getByTestId("mention-dialog");
  await dialog.getByRole("combobox").fill("er");
  await dialog.getByRole("option").first().click();
  // The real reply with the colleague moved from sent to notSent, which is what the backend says when they may not open the record.
  await page.route("**/api/v1/activity/records/*/*/mentions", async (route) => {
    const reply = await route.fetch();
    const body = await reply.json();
    await route.fulfill({ response: reply, json: { ...body, sent: [], notSent: [...body.notSent, ...body.sent] } });
  });
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByTestId("mention-result")).toBeVisible({ timeout: 20_000 });
  await shoot(page, "colleague-picker-not-sent");
});
