// T019 (TS-05 organisation part; FR-008, CR-F016-03 part A): the organisation page shows the same interaction history,
// in the same place, as a person's page. Run with `npm run test:e2e` in simulated mode.
import { expect, test } from "@playwright/test";
import { keyTimelines } from "../support/interaction-doors";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";
import { openInteractionsTab } from "./timeline-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

const organisationCase = () => keyTimelines().find((timeline) => timeline.recordType === "organisation" && timeline.expect === "ok" && timeline.entries.length > 0)!;

test.describe("TS-05 the organisation page's interaction history", () => {
  test("is under the header, left of the chosen interaction at 1280 and above it under 768 CSS pixels", async ({ page }) => {
    const timeline = organisationCase();
    await signInAsSeeded(page, timeline.seededUser);

    await page.setViewportSize({ width: 1280, height: 900 });
    await moveTo(page, `/stakeholders/organisations/${timeline.recordId}`);
    await expect(page.getByTestId("organisation-page")).toBeVisible();
    await openInteractionsTab(page);
    const column = page.locator(".timeline-history");
    const beside = page.getByTestId("selected-item");
    await expect(column.getByTestId("timeline-entry").first()).toBeVisible();
    const [besideBox, columnBox] = [await beside.boundingBox(), await column.boundingBox()];
    expect(besideBox!.x).toBeGreaterThan(columnBox!.x);

    await page.setViewportSize({ width: 375, height: 800 });
    // The columns stack after the page has seen the new width, so the positions are asked for until they have.
    await expect.poll(async () => (await beside.boundingBox())!.y - (await column.boundingBox())!.y).toBeGreaterThan(0);
  });
});
