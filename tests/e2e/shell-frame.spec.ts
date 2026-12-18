// T053 (F-010 FR-001, FR-003, FR-008, FR-009, FR-013, FS-ACC-04): the frame every signed-in page sits in, as a seeded
// Engager sees it. Landmarks on every page; moving between pages through the navigation, the address and Back; the Home,
// not-ready-yet and not-found pages; no control a later feature adds; and no frame on F-004's sign-in pages.
import { expect, test, type Page } from "@playwright/test";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { noHubGroupUser, singleRoleUser } from "../helpers/shell-users";
import { HOME_GREETING, openSignedIn, signInAs, signInToShell } from "./support";

const engager = singleRoleUser("engager");
const allowedItems = NAVIGATION_CATALOGUE.filter((item) => engager.navigationItems.includes(item.itemKey));

async function expectFrameLandmarks(page: Page): Promise<void> {
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
}

test.use({ viewport: { width: 1280, height: 900 } });

test("Home and every allowed item's page have the banner, the Main navigation, main and contentinfo", async ({ page }) => {
  expect(allowedItems.length).toBeGreaterThan(1);
  await signInToShell(page, engager);
  for (const item of allowedItems) {
    await openSignedIn(page, item.path);
    // F-022 builds the Positions item as the "Message library" screen (library-registrations.tsx); the navigation label stays "Positions".
    const pageTitle = item.itemKey === "home" ? HOME_GREETING : item.itemKey === "positions" ? "Message library" : item.title;
    await expect(page.getByTestId("page-title"), item.itemKey).toHaveText(pageTitle);
    await expectFrameLandmarks(page);
  }
});

test("choosing an item changes the address and the title, marks it current, and Back returns to the previous page", async ({ page }) => {
  await signInToShell(page, engager);
  await page.getByTestId("nav-item-stakeholders").click();
  await expect(page).toHaveURL(/\/stakeholders$/);
  await expect(page.getByTestId("page-title")).toHaveText("Stakeholders");
  await expect(page.getByTestId("nav-item-stakeholders")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("nav-item-home")).not.toHaveAttribute("aria-current", "page");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("page-title")).toHaveText(HOME_GREETING);
  await expect(page.getByTestId("nav-item-home")).toHaveAttribute("aria-current", "page");
});

test("opening an allowed item's address directly shows the same page as choosing it", async ({ page }) => {
  await signInToShell(page, engager);
  await openSignedIn(page, "/interactions");
  await expect(page.getByTestId("page-title")).toHaveText("Interactions");
  await expect(page.getByTestId("nav-item-interactions")).toHaveAttribute("aria-current", "page");
  await expect(page.getByTestId("page-message")).toHaveText(/This part of the hub is not ready yet\. Go to Home\./);
});

// F-051 FR-039, FR-042: the title is the greeting and the placeholder is gone; the tab still says Home.
test("Home greets the user and shows no placeholder", async ({ page }) => {
  await signInToShell(page, engager);
  await expect(page.getByTestId("page-title")).toHaveText(HOME_GREETING);
  await expect(page).toHaveTitle(/^Home – /);
  await expect(page.getByTestId("empty-state")).toHaveCount(0);
});

// F-014 built Stakeholders (CR-F014-03), F-025 builds Priority map (CR-F025-05) and F-022 builds Issues (it was this test's
// not-ready-yet page): Issues now shows its list, and no not-ready-yet text.
test("Issues shows the issue list, not the not-ready-yet text", async ({ page }) => {
  await signInToShell(page, engager);
  await openSignedIn(page, "/issues");
  await expect(page.getByTestId("issue-list")).toBeVisible();
  await expect(page.getByText("This part of the hub is not ready yet.")).toHaveCount(0);
});

for (const path of ["/no-such-page", "/stakeholders/ABC"]) {
  test(`${path} shows the not-found text inside the shell`, async ({ page }) => {
    await signInToShell(page, engager);
    await openSignedIn(page, path);
    await expect(page.getByTestId("page-message")).toContainText("We can't find that page. Check the address or go to Home.");
    await expectFrameLandmarks(page);
  });
}

// F-028 (T019) put the Ask button in the header's `ask` place, and F-051 (CR-F051-02) adds one search button, which
// opens the existing palette. The capture count and notifications are not built. F-010's code owner accepts this at G5.
test("the Ask button and the palette button are there; no capture count or notification control exists yet", async ({ page }) => {
  await signInToShell(page, engager);
  const header = page.getByRole("banner");
  await expect(header.getByRole("button", { name: /search/i })).toHaveCount(1);
  for (const name of [/capture/i, /notification/i]) {
    await expect(header.getByRole("button", { name })).toHaveCount(0);
    await expect(header.getByRole("link", { name })).toHaveCount(0);
    await expect(header.getByRole("searchbox")).toHaveCount(0);
  }
  await expect(header.getByTestId("header-ask")).toHaveCount(1);
  await expect(page.getByTestId("header-place-ask")).toHaveCount(0);
  // The other reserved places are there, empty and hidden from screen readers.
  for (const name of ["search", "capture-inbox", "notifications"]) {
    await expect(page.getByTestId(`header-place-${name}`)).toBeEmpty();
    await expect(page.getByTestId(`header-place-${name}`)).toHaveAttribute("aria-hidden", "true");
  }
});

test("F-004's sign-in page and its not-allowed message have no header, navigation or footer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await signInAs(page, noHubGroupUser().userPrincipalName);
  await expect(page.getByText("Your account does not have access to the hub.", { exact: false })).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
});
