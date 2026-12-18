// F-031 T090 (TS-35; FR-021, Story 8 scenario 6; UI-09): the "Weekly digest" card on the profile page. It shows the channel and the day in
// force, saves a new choice, and links to the digest. A user who never chose is told which default applies. All of it is reachable by
// keyboard alone. The save and the read-back are the real doors; the "never chose" sentence is checked on a reply the test supplies,
// because the seed gives some users a choice already.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1440, height: 900 } });

async function openProfile(page: Page, who = singleRoleUser("engager", 0)): Promise<void> {
  await signInToShell(page, who);
  await openSignedIn(page, "/profile");
}

const card = (page: Page) => page.getByRole("region", { name: "Weekly digest" });

test("us8_s1 the card shows how we tell you, which day and the time, and a link to the digest", async ({ page }) => {
  await openProfile(page);
  await expect(card(page)).toBeVisible();
  await expect(card(page).getByLabel("How we tell you")).toBeVisible();
  await expect(card(page).getByLabel("Which day")).toBeVisible();
  await expect(card(page).getByText(/^We tell you at \d\d:\d\d Canberra time\.$/)).toBeVisible();
  await expect(card(page).getByRole("link", { name: "Your weekly digest" })).toHaveAttribute("href", "/digest");
});

test("us8_s2 a user who never chose is told the default that applies", async ({ page }) => {
  await page.route("**/api/v1/me/digest-choice", (route) => route.request().method() === "GET"
    ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ channel: "teams", day: "monday", time: "07:00", chosen: false }) })
    : route.continue());
  await openProfile(page);
  await expect(card(page).getByText("You are using the default: Teams, Monday.")).toBeVisible();
});

test("us8_s3 a new choice is saved, the page says so, and it is still there after a reload", async ({ page }) => {
  await openProfile(page);
  await card(page).getByLabel("How we tell you").selectOption("email");
  await card(page).getByLabel("Which day").selectOption("friday");
  await card(page).getByRole("button", { name: "Save" }).click();
  await expect(card(page).getByText("Saved. Your next notice will come on Friday.")).toBeVisible();
  await page.reload();
  await expect(card(page).getByLabel("How we tell you")).toHaveValue("email");
  await expect(card(page).getByLabel("Which day")).toHaveValue("friday");
  await expect(card(page).getByText(/^You are using the default/)).toHaveCount(0);
});

test("us8_s6 the card is worked with the keyboard alone, and the link opens the same digest as the notice link", async ({ page }) => {
  await openProfile(page);
  await card(page).getByLabel("How we tell you").focus();
  await page.keyboard.press("t");
  await page.keyboard.press("Tab");
  await page.keyboard.press("w");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(card(page).getByText("Saved. Your next notice will come on Wednesday.")).toBeVisible();
  await expect(card(page).getByLabel("How we tell you")).toHaveValue("teams");
  await card(page).getByRole("link", { name: "Your weekly digest" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/digest$/);
  await expect(page.getByRole("heading", { name: "Your weekly digest" })).toBeVisible();
});

test("us8_s7 a user without a business role has no digest card", async ({ page }) => {
  await openProfile(page, singleRoleUser("hub_administrator", 0));
  await expect(card(page)).toHaveCount(0);
});
