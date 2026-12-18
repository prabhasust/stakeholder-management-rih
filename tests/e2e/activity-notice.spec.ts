// F-035 T053 (privacy notice part; FR-024, Story 6 sc. 10, UI-08): the privacy notice, opened from the footer of the activity feed,
// holds the paragraph that says the hub records follows, mentions sent and received, and items marked noted, and that only the
// person who made an update can see who marked it. The words are the profile's (CR-F035-05 C), not the page's.
import { expect, test } from "@playwright/test";
import { moveTo, signInAsSeeded } from "./framework-support";
import { seededUsers } from "../../data/synthetic/seeded-users";

test.use({ viewport: { width: 1280, height: 900 } });

const UI_08 = "The hub records which records you follow, the mentions you send and receive, and the updates you mark as noted. "
  + "The person who made an update can see who marked it as noted. Nobody else can.";

test("fr_024 the footer's privacy notice on the feed holds the activity paragraph", async ({ page }) => {
  const user = seededUsers().find((candidate) => candidate.roles.includes("engager"));
  if (user === undefined) throw new Error("No seeded engager.");
  await signInAsSeeded(page, user.hubUserId);
  await moveTo(page, "/feed");
  await page.getByTestId("shell-footer").getByRole("button", { name: "Privacy notice" }).click();
  const notice = page.locator("dialog[open][data-testid='privacy-notice']");
  await expect(notice).toBeVisible();
  await expect(notice).toContainText(UI_08);
});
