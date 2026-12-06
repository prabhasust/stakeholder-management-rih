// T019 (TS-05 organisation part; FR-008, CR-F016-03 part A): the organisation page shows the same timeline column and
// order as a person's page. Run with `npm run test:e2e` in simulated mode.
import { expect, test } from "@playwright/test";
import { keyTimelines } from "../support/interaction-doors";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

const organisationCase = () => keyTimelines().find((timeline) => timeline.recordType === "organisation" && timeline.expect === "ok" && timeline.entries.length > 0)!;

test.describe("TS-05 the organisation page's timeline column", () => {
  test("sits beside the key details at 1280 and below them under 768 CSS pixels, with entries", async ({ page }) => {
    const timeline = organisationCase();
    await signInAsSeeded(page, timeline.seededUser);

    await page.setViewportSize({ width: 1280, height: 900 });
    await moveTo(page, `/stakeholders/organisations/${timeline.recordId}`);
    await expect(page.getByTestId("organisation-page")).toBeVisible();
    const details = page.getByTestId("summary-column-key-details");
    const column = page.getByTestId("summary-column-timeline");
    await expect(column).toBeVisible();
    await expect(column.getByTestId("timeline-entry").first()).toBeVisible();
    const [detailsBox, columnBox] = [await details.boundingBox(), await column.boundingBox()];
    expect(columnBox!.x).toBeGreaterThan(detailsBox!.x);

    await page.setViewportSize({ width: 375, height: 800 });
    // The columns stack after the page has seen the new width, so the positions are asked for until they have.
    await expect.poll(async () => (await column.boundingBox())!.y - (await details.boundingBox())!.y).toBeGreaterThan(0);
  });
});
