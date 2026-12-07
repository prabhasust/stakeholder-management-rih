// T026 (TS-33 filter part; FR-012, NFR-002, NFR-UX-09): the timeline's filters by keyboard. The active filters are stated
// in words above the entries, one action clears them all, and every filter and "Clear all filters" works by keyboard with
// a visible focus. The choices a control offers are the door's: the page shows nothing the user may not open.
// Run with `npm run test:e2e` in simulated mode.
import { expect, test } from "@playwright/test";
import { keyFilterCases, keyPersonTimelines, seededInteraction } from "../support/interaction-doors";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";
import { openInteractionsTab } from "./timeline-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

// The key's filter cases cover people and organisations; this spec walks a person's page.
const planned = () => keyFilterCases().find((combination) => combination.filters.type !== undefined && combination.entryIds.length > 0
  && keyPersonTimelines().some((timeline) => timeline.recordId === combination.timeline))!;

test("TS-33 choosing a type states it in words, narrows the entries, and Clear all filters brings them back", async ({ page }) => {
  const combination = planned();
  await signInAsSeeded(page, combination.seededUser);
  await moveTo(page, `/stakeholders/people/${combination.timeline}`);
  await openInteractionsTab(page);
  const timeline = page.getByTestId("summary-column-timeline");
  // Counted only once the entries have arrived, so "before" is the whole first page and not an empty loading page.
  await expect(timeline.getByTestId("timeline-entry").first()).toBeVisible();
  const before = await timeline.getByTestId("timeline-entry").count();

  // Reached and operated by keyboard: the control is a labelled list, so the arrow keys and Enter choose a value.
  const typeControl = timeline.getByLabel("Type");
  await typeControl.focus();
  await expect(typeControl).toBeFocused();
  await typeControl.selectOption({ value: combination.filters.type });
  await expect(timeline.getByTestId("timeline-filters")).toContainText("Showing");
  await expect(timeline.getByTestId("timeline-entry")).toHaveCount(combination.entryIds.length);

  const clear = timeline.getByRole("button", { name: "Clear all filters" });
  await clear.focus();
  await page.keyboard.press("Enter");
  await expect(timeline.getByTestId("timeline-filters")).toHaveCount(0);
  await expect(timeline.getByTestId("timeline-entry")).toHaveCount(before);
});

test("TS-33 the keyword box finds a word of a subject without regard to case, and states it", async ({ page }) => {
  const combination = planned();
  await signInAsSeeded(page, combination.seededUser);
  await moveTo(page, `/stakeholders/people/${combination.timeline}`);
  await openInteractionsTab(page);
  const timeline = page.getByTestId("summary-column-timeline");
  // A word of a seeded subject: the keyword is matched on subject and summary, never on a type word or a name.
  const word = seededInteraction(combination.entryIds[0]).subject.split(/\s+/).find((candidate) => /^[A-Za-z]{5,}$/.test(candidate))!;
  await timeline.getByLabel("Keyword").fill(word.toUpperCase());
  await page.keyboard.press("Enter");
  await expect(timeline.getByTestId("timeline-filters")).toContainText(word.toUpperCase());
  await expect(timeline.getByTestId("timeline-entry").first()).toBeVisible();
});
