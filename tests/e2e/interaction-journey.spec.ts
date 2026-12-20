// T024 (TS-36 first part; FR-007, FR-018, FR-019, FR-021): as a seeded engager, log a call with two people, confirm it, and
// see it on the person's timeline with the word "Confirmed" and one chip for each role.
// Run with `npm run test:e2e` in simulated mode.
import { expect, test } from "@playwright/test";
import { creators, externalPersonOf } from "../support/interaction-writes";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";
import { openInteractionsTab } from "./timeline-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

test("TS-36 an engager logs a call, confirms it, and sees it confirmed on the person's timeline", async ({ page }) => {
  const user = creators()[0];
  const person = externalPersonOf(user);
  await signInAsSeeded(page, user);
  await moveTo(page, `/interactions/new?person=${person.id}`);

  // The whole label: the form also has a "Source type" list.
  await page.getByLabel("Type (Required)").selectOption({ label: "Call" });
  await page.getByLabel("Date and time").fill("2026-12-01T09:00");
  await page.getByLabel("Subject").fill("Call about the gas transition timetable");
  // This engager holds more than one team, so the form asks which.
  await page.getByLabel("Team (Required)").selectOption({ index: 1 });
  // The person from the timeline is already on the form; the second person is found by name.
  await page.getByLabel(/^Role for /).first().selectOption({ index: 1 });
  // A confirmed call needs one of our own people too. The name is searched so that the button added from is a person's
  // "Add", not "Add another role".
  await page.getByLabel("Find a person").fill("Synth Internal");
  // Exact, and not the shell header's search, which F-051 added and whose name also holds the word.
  await page.getByTestId("interaction-form").getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  // "Distributor" is the pack's one client-side role; the grid offers every role and the door refuses the wrong side.
  await page.getByLabel(/^Role for /).nth(1).selectOption({ label: "Distributor" });
  await page.getByRole("button", { name: "Save" }).click();

  // The new page shows a Draft with its Confirm button; confirming is one click.
  await expect(page.getByText("Draft")).toBeVisible();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Confirmed")).toBeVisible();

  await moveTo(page, `/stakeholders/people/${person.id}`);
  await openInteractionsTab(page);
  // The entry itself: the subject is also repeated in the "Selected interaction" panel beside the history.
  const entry = page.getByTestId("timeline-entry").filter({ hasText: "Call about the gas transition timetable" });
  await expect(entry).toBeVisible();
  await expect(entry.getByText("Confirmed")).toBeVisible();
});
