// F-016 pictures for the code gate (constitution P21; pr feedback 6): every screen the feature adds or changes, as a
// person sees it on the started system, at 1440 × 900 and 390 × 844. Light for all; the person history and the
// interaction page in dark and contrast too. Run with `npm run test:e2e:shots-timeline`; without it every test here is
// skipped, so a normal run writes nothing. Synthetic data only.
import { mkdirSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { keyPersonTimelines, keyTimelines } from "../support/interaction-doors";
import { keyRemovalCases, nonCreators, openedSourceCase } from "../support/interaction-writes";
import { userWithRole } from "./design-screen-states";
import { VALUE_SETS, waitUntilLoaded, type ValueSet } from "./design-screens";
import { moveTo, signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown } from "./support";
import { openInteractionsTab } from "./timeline-support";

const folder = "specs/016-interaction-history/evidence";
const SIZES = [{ name: "1440", width: 1440, height: 900 }, { name: "390", width: 390, height: 844 }] as const;

test.skip(process.env.TIMELINE_SHOTS !== "1", "Set TIMELINE_SHOTS=1 to take the F-016 pictures.");
test.use({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
test.beforeAll(() => mkdirSync(folder, { recursive: true }));

const personWith = () => keyPersonTimelines().filter((timeline) => timeline.expect === "ok")
  .sort((a, b) => b.entries.length - a.entries.length)[0];
const personWithout = () => keyPersonTimelines().find((timeline) => timeline.expect === "ok" && timeline.entries.length === 0)!;
const organisation = () => keyTimelines().find((timeline) => timeline.recordType === "organisation" && timeline.expect === "ok" && timeline.entries.length > 0)!;

/** The light set in the ordinary browser frame; dark and contrast come from the Teams theme value (F-010 FR-028). */
async function signIn(page: Page, user: string, set: ValueSet = "light"): Promise<void> {
  await page.goto(set === "light" ? "/" : `/?host=teams&theme=${set}`);
  await signInAsSeeded(page, user);
  await acceptPrivacyNoticeIfShown(page);
}

/** What is shown now, at both sizes: the whole page, once the loading bars have gone. */
async function shoot(page: Page, name: string, options: { wholePage: boolean; show?: Locator } = { wholePage: true }): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await waitUntilLoaded(page);
    await page.waitForTimeout(500);
    await page.mouse.move(0, 0);
    if (options.wholePage) {
      // A window as tall as the page: what sticks to the window's foot or head is then drawn where the page ends.
      await page.evaluate(() => window.scrollTo(0, 0));
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: size.width, height: Math.max(height, size.height) });
    }
    // A picture of the window shows the part it is about, in its middle, clear of the bar at a phone's foot.
    await options.show?.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await page.screenshot({ path: `${folder}/${name}-${size.name}.png`, animations: "disabled" });
  }
  await page.setViewportSize({ width: SIZES[0].width, height: SIZES[0].height });
}

async function openHistory(page: Page, path: string): Promise<void> {
  await moveTo(page, path);
  await openInteractionsTab(page);
}

const entries = (page: Page) => page.getByTestId("timeline-entry");

for (const set of VALUE_SETS) {
  test(`person history with an entry selected, ${set}`, async ({ page }) => {
    await signIn(page, personWith().seededUser, set);
    await openHistory(page, `/stakeholders/people/${personWith().recordId}`);
    await entries(page).nth(1).getByTestId("entry-details").click();
    await expect(page.getByTestId("selected-item")).toBeVisible();
    await shoot(page, `person-history-${set}`);
  });

  test(`interaction page, ${set}`, async ({ page }) => {
    const source = openedSourceCase("email");
    await signIn(page, source.seededUser, set);
    await moveTo(page, `/interactions/${source.interaction}`);
    await expect(page.getByTestId("record-page")).toBeVisible();
    await shoot(page, `interaction-page-${set}`);
  });
}

test("organisation history with an entry selected", async ({ page }) => {
  await signIn(page, organisation().seededUser);
  await openHistory(page, `/stakeholders/organisations/${organisation().recordId}`);
  await expect(page.getByTestId("selected-item")).toBeVisible();
  await shoot(page, "organisation-history");
});

test("person history: no match, and a history that could not be read", async ({ page }) => {
  await signIn(page, personWith().seededUser);
  await openHistory(page, `/stakeholders/people/${personWith().recordId}`);
  await expect(entries(page).first()).toBeVisible();
  await page.getByTestId("summary-column-timeline").getByLabel("Keyword").fill("zzzz");
  await page.keyboard.press("Enter");
  await expect(entries(page)).toHaveCount(0);
  await shoot(page, "person-history-no-match");

  await page.route("**/api/v1/timeline/query", (route) => route.fulfill({ status: 503, contentType: "application/problem+json", body: "{}" }));
  await moveTo(page, "/");
  await openHistory(page, `/stakeholders/people/${personWith().recordId}`);
  await expect(page.getByTestId("summary-column-timeline").getByRole("button", { name: "Try again" })).toBeVisible();
  await shoot(page, "person-history-error");
});

test("person history with no interactions", async ({ page }) => {
  await signIn(page, personWithout().seededUser);
  await openHistory(page, `/stakeholders/people/${personWithout().recordId}`);
  await expect(page.getByText("No interactions yet.")).toBeVisible();
  await shoot(page, "person-history-empty");
});

test("source panel, opened", async ({ page }) => {
  const source = openedSourceCase("email");
  await signIn(page, source.seededUser);
  await moveTo(page, `/interactions/${source.interaction}`);
  await page.getByRole("button", { name: "View source" }).click();
  await expect(page.getByTestId("source-panel").getByTestId("source-title")).not.toBeEmpty();
  await shoot(page, "source-panel", { wholePage: false, show: page.getByTestId("source-panel") });

  await page.keyboard.press("Escape");
  await page.route("**/api/v1/interactions/*/source", (route) => route.fulfill({ status: 503, contentType: "application/problem+json", body: "{}" }));
  await page.getByRole("button", { name: "View source" }).click();
  await expect(page.getByTestId("source-panel")).toBeVisible();
  await page.waitForTimeout(800);
  await shoot(page, "source-panel-error", { wholePage: false, show: page.getByTestId("source-panel") });
});

test("log form, with its errors, and the edit form with an error", async ({ page }) => {
  const source = openedSourceCase("email");
  await signIn(page, source.seededUser);
  await moveTo(page, "/interactions/new");
  await expect(page.getByLabel("Type (Required)")).toBeVisible();
  await shoot(page, "log-form");
  await shoot(page, "log-form-foot", { wholePage: false });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("field-error").first()).toBeVisible();
  await shoot(page, "log-form-error");

  await moveTo(page, `/interactions/${source.interaction}/edit`);
  await page.getByLabel("Subject").fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("field-error").first()).toBeVisible();
  await shoot(page, "edit-form-error");
});

test("log form refused", async ({ page }) => {
  await signIn(page, nonCreators()[0]);
  await moveTo(page, "/interactions/new");
  await expect(page.getByRole("alert")).toBeVisible();
  await shoot(page, "log-form-refused");
});

test("interaction page not found", async ({ page }) => {
  await signIn(page, personWith().seededUser);
  await moveTo(page, "/interactions/00000000-0000-4000-8000-00000000dead");
  await page.waitForTimeout(1000);
  await shoot(page, "interaction-not-found");
});

test("interactions home and the removed list, empty and with one", async ({ page }) => {
  const removal = keyRemovalCases().find((entry) => entry.caseId === "INT-14-1")!;
  await signIn(page, removal.seededUser);
  await moveTo(page, "/interactions");
  await expect(page.getByTestId("interactions-page")).toBeVisible();
  await shoot(page, "interactions-home");

  await page.getByRole("link", { name: "Soft-deleted interactions" }).click();
  await expect(page.getByTestId("empty-state").or(page.getByTestId("removed-interactions"))).toBeVisible();
  await shoot(page, "removed-list-empty");

  await moveTo(page, `/interactions/${removal.steps[0].interaction}`);
  await page.getByRole("button", { name: "Soft delete" }).click();
  await shoot(page, "interaction-remove-confirm");
  await page.getByTestId("remove-confirm").getByRole("button", { name: "Soft delete" }).click();
  await expect(page.getByText("Soft delete")).toHaveCount(0);
  await moveTo(page, "/interactions");
  await page.getByRole("link", { name: "Soft-deleted interactions" }).click();
  await expect(page.getByTestId("removed-interactions")).toBeVisible();
  await shoot(page, "removed-list");

  // Put back, so the run leaves the mock's records as it found them.
  await page.getByRole("button", { name: "Restore" }).first().click();
});

test("Home, with the ways in to logging that the Interactions pages switch on", async ({ page }) => {
  await signIn(page, userWithRole("engager"));
  await moveTo(page, "/");
  await expect(page.getByTestId("home-tile-log-an-interaction")).toBeVisible();
  await shoot(page, "home");
});

test("interactions home for a user with no restore list", async ({ page }) => {
  await signIn(page, userWithRole("engager"));
  await moveTo(page, "/interactions");
  // With no restore list to link to, the shell's "not ready yet" page is shown (UI-05).
  await expect(page.getByTestId("page-title")).toHaveText("Interactions");
  await shoot(page, "interactions-home-engager");
});
