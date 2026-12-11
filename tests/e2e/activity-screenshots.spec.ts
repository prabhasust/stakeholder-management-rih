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

test("feed with a filter chosen, stated in words", async ({ page }) => {
  await signIn(page, busyUser());
  await moveTo(page, "/feed");
  await expect(page.getByTestId("feed-card").first()).toBeVisible({ timeout: 20_000 });
  // The filter pills only: a card's own "Following" control has the same name as a pill.
  await page.locator("button.filter-pill", { hasText: /^Mine$/ }).click();
  await expect(page.getByTestId("feed-filter-words")).toHaveText(/records you own/);
  await shoot(page, "feed-filter-chosen");
});

test("feed empty (M-01)", async ({ page }) => {
  const user = quietUser();
  test.skip(user === undefined, "The key has no user with an empty feed.");
  await signIn(page, user!);
  await moveTo(page, "/feed");
  await expect(page.getByTestId("feed-empty")).toBeVisible({ timeout: 20_000 });
  await shoot(page, "feed-empty");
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
