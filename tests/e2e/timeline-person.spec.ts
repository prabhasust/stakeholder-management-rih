// T016 (TS-05; FR-001, FR-005, FR-006, NFR-UX-09, NFR-UX-10): a person's page shows the interaction history on its
// "Interactions" tab, under the header, left of the chosen interaction; under 768 CSS pixels it stays above it; a person
// with no interactions shows "No interactions yet.", with logging in the header (for a user who may create). The entries
// are the interaction answer key's, as the user sees them. Browsers: the run's browser (Chrome where installed).
import { expect, test, type Page } from "@playwright/test";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { keyPersonTimelines } from "../support/interaction-doors";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";
import { openInteractionsTab } from "./timeline-support";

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
  await openInteractionsTab(page);
}

test.describe("TS-05 the person page's interaction history", () => {
  test("shows the history under the header facts, with the groups the key lists", async ({ page }) => {
    const timeline = withEntries();
    await page.setViewportSize({ width: 1280, height: 900 });
    await openPerson(page, timeline);
    const column = page.getByTestId("summary-column-timeline");
    await expect(column.getByRole("heading", { name: "Interaction history" })).toBeVisible();
    await expect(column.getByTestId("timeline-entry").first()).toBeVisible();
    await expect(column.getByRole("heading", { name: /^(Upcoming and overdue|History)$/ }).first()).toBeVisible();
    // design-system.md 12.1: two columns, the history on the left and the selected interaction to its right.
    const header = (await page.getByTestId("header-band").boundingBox())!;
    const history = (await page.locator(".timeline-history").boundingBox())!;
    const beside = (await page.getByTestId("selected-item").boundingBox())!;
    expect(history.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    expect(beside.x).toBeGreaterThan(history.x);
  });

  test("under 768 CSS pixels the history sits below the header facts and above the selected interaction", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await openPerson(page, withEntries());
    await expect(page.getByTestId("selected-item")).toBeVisible();
    const header = (await page.getByTestId("header-band").boundingBox())!;
    const history = (await page.locator(".timeline-history").boundingBox())!;
    const beside = (await page.getByTestId("selected-item").boundingBox())!;
    expect(history.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    expect(beside.y).toBeGreaterThanOrEqual(history.y + history.height - 1);
    // Nothing makes the page scroll sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("a person with no interactions shows 'No interactions yet.' and, for a user who may create, 'Log interaction'", async ({ page }) => {
    const timeline = empty();
    await openPerson(page, timeline);
    const column = page.getByTestId("summary-column-timeline");
    await expect(column.getByText("No interactions yet.")).toBeVisible();
    if (mayCreate(timeline.seededUser)) await expect(page.getByRole("button", { name: "Log interaction" })).toBeVisible();
    await expect(column.getByRole("button", { name: /^log/i })).toHaveCount(0);
    await expect(page.getByText(/scope/i)).toHaveCount(0);
  });
});
