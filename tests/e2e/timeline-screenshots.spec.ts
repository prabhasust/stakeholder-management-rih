// F-016 pictures for the code gate (pr feedback 4): the interaction history as a person sees it, at 1280 CSS pixels in
// the light theme. Run with `npm run test:e2e:shots-timeline`; without it every test here is skipped, so a normal run
// writes nothing. Synthetic data only.
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { keyFilterCases, keyPersonTimelines, keyTimelines } from "../support/interaction-doors";
import { waitUntilLoaded } from "./design-screens";
import { moveTo, signInAsSeeded } from "./framework-support";

const folder = "specs/016-interaction-history/evidence";

test.skip(process.env.TIMELINE_SHOTS !== "1", "Set TIMELINE_SHOTS=1 to take the timeline pictures.");
test.use({ viewport: { width: 1280, height: 900 }, colorScheme: "light" });
test.beforeAll(() => mkdirSync(folder, { recursive: true }));

const withEntries = () => keyPersonTimelines().find((timeline) => timeline.expect === "ok" && timeline.entries.length > 0)!;
const withNone = () => keyPersonTimelines().find((timeline) => timeline.expect === "ok" && timeline.entries.length === 0)!;
const organisation = () => keyTimelines().find((timeline) => timeline.recordType === "organisation" && timeline.expect === "ok" && timeline.entries.length > 0)!;
const filtered = () => keyFilterCases().find((combination) => combination.filters.type !== undefined && combination.entryIds.length > 0
  && keyPersonTimelines().some((timeline) => timeline.recordId === combination.timeline))!;

async function open(page: Page, user: string, path: string): Promise<void> {
  await signInAsSeeded(page, user);
  await moveTo(page, path);
}

/** The whole page, once the loading bars have gone and what follows them has drawn. */
async function shoot(page: Page, name: string): Promise<void> {
  await waitUntilLoaded(page);
  await page.waitForTimeout(800);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true, animations: "disabled" });
}

const history = (page: Page) => page.getByTestId("summary-column-timeline");

test("person page with history", async ({ page }) => {
  await open(page, withEntries().seededUser, `/stakeholders/people/${withEntries().recordId}`);
  await expect(history(page).getByTestId("timeline-entry").first()).toBeVisible();
  await shoot(page, "timeline-person");
});

test("person page with a type filter", async ({ page }) => {
  const combination = filtered();
  await open(page, combination.seededUser, `/stakeholders/people/${combination.timeline}`);
  await expect(history(page).getByTestId("timeline-entry").first()).toBeVisible();
  await history(page).getByLabel("Type").selectOption({ value: combination.filters.type });
  await expect(history(page).getByTestId("timeline-entry")).toHaveCount(combination.entryIds.length);
  await shoot(page, "timeline-person-filtered");
});

test("person page with no interactions", async ({ page }) => {
  await open(page, withNone().seededUser, `/stakeholders/people/${withNone().recordId}`);
  await expect(history(page).getByText("No interactions yet.")).toBeVisible();
  await shoot(page, "timeline-person-empty");
});

test("organisation page with history", async ({ page }) => {
  await open(page, organisation().seededUser, `/stakeholders/organisations/${organisation().recordId}`);
  await expect(history(page).getByTestId("timeline-entry").first()).toBeVisible();
  await shoot(page, "timeline-organisation");
});
