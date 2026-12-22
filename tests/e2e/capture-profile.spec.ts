// F-018 T035 (TS-11, TS-48; FR-006, NFR-PRV-06, NFR-UX-04): the calendar matching card of the profile page. The cases
// with the switch need the run started with SRIH_E2E_CALENDAR_MATCHING=on; the shipped-default case needs it without.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { matchingSwitchedOn, userOf } from "./capture-support";
import { moveTo, resetRecords, signInAsSeeded, webMode } from "./framework-support";
import { signInToShell } from "./support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");

const NOTICE = "Calendar matching reads your own calendar's meetings: the subject, times, and attendees' names and work emails. "
  + "It offers meetings with known stakeholders in your capture inbox after they end. Private meetings are never read. "
  + "You can turn it off at any time.";
const NOT_SWITCHED_ON = "Calendar matching is not switched on yet. Your calendar is not being matched.";

/** A seeded engager with no calendar matching decision yet. */
const NEW_USER = () => userOf("CAP-C14-it07-opted-in-and-not", 1);

async function openProfile(page: Page): Promise<void> {
  await page.getByTestId("user-menu-button").click();
  await page.getByRole("menuitem", { name: "Your profile" }).click();
  await expect(page.getByRole("region", { name: "Calendar matching" })).toBeVisible();
}

test.beforeEach(async ({ request }) => resetRecords(request));

test("TS-11 a new user sees matching off with the notice, and one switch turns it on", async ({ page }) => {
  test.skip(!matchingSwitchedOn, "Needs the calendar matching test switch.");
  await signInAsSeeded(page, NEW_USER());
  await openProfile(page);

  const card = page.getByRole("region", { name: "Calendar matching" });
  await expect(card).toContainText(NOTICE);
  const matchingSwitch = card.getByRole("switch");
  await expect(matchingSwitch).toHaveCount(1);
  await expect(matchingSwitch).not.toBeChecked();
  await matchingSwitch.click();
  await expect(matchingSwitch).toBeChecked();
  await expect(card).toContainText("On since");

  // The setting is the hub's, not the page's: it is still on after a reload.
  await page.reload();
  await expect(page.getByRole("region", { name: "Calendar matching" }).getByRole("switch")).toBeChecked();
});

test("TS-48 as shipped the card says it is not switched on and offers no switch", async ({ page }) => {
  test.skip(matchingSwitchedOn, "This run turned calendar matching on.");
  await signInAsSeeded(page, NEW_USER());
  await openProfile(page);

  const card = page.getByRole("region", { name: "Calendar matching" });
  await expect(card).toContainText(NOT_SWITCHED_ON);
  await expect(card.getByRole("switch")).toHaveCount(0);
});

// F-032 changed this test (listed in the G5 pack): the profile page now also holds every user's notification choices (FR-015), so a user
// without capture has the entry and the page, with the notifications card and without the calendar matching card.
test("TS-47 a user without capture has the profile page with the notification choices and no calendar matching card", async ({ page }) => {
  await signInToShell(page, singleRoleUser("executive"));
  await page.getByTestId("user-menu-button").click();
  await page.getByRole("menuitem", { name: "Your profile" }).click();
  await expect(page.getByRole("region", { name: "Notifications" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Calendar matching" })).toHaveCount(0);
});
