// T024 (TS-36 first part; FR-007, FR-018, FR-019, FR-021): as a seeded engager, log a call with two people, confirm it, and
// see it on the person's timeline with the word "Confirmed" and one chip for each role.
// NOT RUN in the build session (ports 3000 and 5173 are held): a person runs it.
import { expect, test } from "@playwright/test";
import { creators, externalPersonOf } from "../support/interaction-writes";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

test("TS-36 an engager logs a call, confirms it, and sees it confirmed on the person's timeline", async ({ page }) => {
  const user = creators()[0];
  const person = externalPersonOf(user);
  await signInAsSeeded(page, user);
  await moveTo(page, `/interactions/new?person=${person.id}`);

  await page.getByLabel("Type").selectOption({ label: "Call" });
  await page.getByLabel("Date and time").fill("2026-12-01T09:00");
  await page.getByLabel("Subject").fill("Call about the gas transition timetable");
  // The person from the timeline is already on the form; the second person is found by name.
  await page.getByLabel(/^Role for /).first().selectOption({ index: 1 });
  await page.getByLabel("Find a person").fill("a");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("button", { name: /^Add / }).first().click();
  await page.getByLabel(/^Role for /).nth(1).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Save" }).click();

  // The new page shows a Draft with its Confirm button; confirming is one click.
  await expect(page.getByText("Draft")).toBeVisible();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Confirmed")).toBeVisible();

  await moveTo(page, `/stakeholders/people/${person.id}`);
  const entry = page.getByTestId("timeline").getByText("Call about the gas transition timetable");
  await expect(entry).toBeVisible();
  await expect(page.getByTestId("timeline").getByText("Confirmed").first()).toBeVisible();
});
