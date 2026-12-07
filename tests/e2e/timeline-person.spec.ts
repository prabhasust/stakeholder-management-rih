// T016 (TS-05; FR-001, FR-005, FR-006, NFR-UX-09, NFR-UX-10): a person's page shows the interaction history in the main
// column of F-051's page, under the header's key facts; under 768 CSS pixels it stays above the side cards; a person with no
// interactions shows "No interactions yet." and "Log one" (for a user who may create). The entries are the interaction
// answer key's, as the user sees them. Browsers: the run's browser (Chrome where installed, playwright.config.ts).
import { expect, test, type Page } from "@playwright/test";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { keyPersonTimelines } from "../support/interaction-doors";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

const found = () => keyPersonTimelines().filter((timeline) => timeline.expect === "ok");
const withEntries = () => found().filter((timeline) => timeline.entries.length > 0)[0];
const empty = () => found().find((timeline) => timeline.entries.length === 0)!;
const mayCreate = (hubUserId: string) =>
  (seededUsers().find((user) => user.hubUserId === hubUserId)?.roles ?? []).some((role) => ["engager", "relationship_owner", "se_lead", "data_steward"].includes(role));

async function openPerson(page: Page, timeline: { seededUser: string; recordId: string }): Promise<void> {
  await signInAsSeeded(page, timeline.seededUser);
  await moveTo(page, `/stakeholders/people/${timeline.recordId}`);
  await expect(page.getByTestId("person-page")).toBeVisible();
}

test.describe("TS-05 the person page's interaction history", () => {
  test("shows the history in the main column under the header facts, with the groups the key lists", async ({ page }) => {
    const timeline = withEntries();
    await page.setViewportSize({ width: 1280, height: 900 });
    await openPerson(page, timeline);
    const column = page.getByTestId("summary-column-timeline");
    await expect(column.getByRole("heading", { name: "Interaction history" })).toBeVisible();
    await expect(column.getByTestId("timeline-entry").first()).toBeVisible();
    await expect(column.getByRole("heading", { name: /^(Upcoming and overdue|History)$/ }).first()).toBeVisible();
    // F-051's two columns (design-system.md 12.1): the history on the left, the side cards to its right.
    const header = (await page.getByTestId("header-band").boundingBox())!;
    const history = (await column.boundingBox())!;
    const side = (await page.locator(".register-column-side").boundingBox())!;
    expect(history.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    expect(side.x).toBeGreaterThan(history.x);
  });

  test("under 768 CSS pixels the history sits below the header facts and above the side cards", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await openPerson(page, withEntries());
    const header = (await page.getByTestId("header-band").boundingBox())!;
    const history = (await page.getByTestId("summary-column-timeline").boundingBox())!;
    const side = (await page.locator(".register-column-side").boundingBox())!;
    expect(history.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    expect(side.y).toBeGreaterThanOrEqual(history.y + history.height - 1);
    // Nothing makes the page scroll sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("a person with no interactions shows 'No interactions yet.' and, for a user who may create, 'Log one'", async ({ page }) => {
    const timeline = empty();
    await openPerson(page, timeline);
    const column = page.getByTestId("summary-column-timeline");
    await expect(column.getByText("No interactions yet.")).toBeVisible();
    if (mayCreate(timeline.seededUser)) await expect(column.getByRole("button", { name: "Log one" })).toBeVisible();
    await expect(page.getByText(/scope/i)).toHaveCount(0);
  });
});
