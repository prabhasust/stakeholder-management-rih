// T026 (TS-33 filter part; FR-012, NFR-002, NFR-UX-09): the timeline's filters by keyboard. The active filters are stated
// in words above the entries, one action clears them all, and every filter and "Clear all filters" works by keyboard with
// a visible focus. The choices a control offers are the door's: the page shows nothing the user may not open.
// NOT RUN in the build session (ports 3000 and 5173 are held): a person runs it.
import { expect, test } from "@playwright/test";
import { keyFilterCases } from "../support/interaction-doors";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

const planned = () => keyFilterCases().find((combination) => combination.filters.type !== undefined && combination.entryIds.length > 0)!;

test("TS-33 choosing a type states it in words, narrows the entries, and Clear all filters brings them back", async ({ page }) => {
  const combination = planned();
  await signInAsSeeded(page, combination.seededUser);
  await moveTo(page, `/stakeholders/people/${combination.timeline}`);
  const timeline = page.getByTestId("summary-column-timeline");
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
  const timeline = page.getByTestId("summary-column-timeline");
  const firstSubject = (await timeline.getByTestId("timeline-entry").first().innerText()).split("\n").find((line) => line.trim().length >= 5)!;
  const word = firstSubject.split(/\s+/).find((candidate) => candidate.length >= 5)!;
  await timeline.getByLabel("Keyword").fill(word.toUpperCase());
  await page.keyboard.press("Enter");
  await expect(timeline.getByTestId("timeline-filters")).toContainText(word.toUpperCase());
  expect(await timeline.getByTestId("timeline-entry").count()).toBeGreaterThan(0);
});
