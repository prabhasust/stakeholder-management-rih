// T075 (F-010 FR-023, NFR-UX-06, FR-004): the shell at each width. 1280 px shows group and item names; 1000 px shows icons,
// each link keeping its accessible name and showing its label on focus and on hover; 375 px swaps the left navigation for
// a bottom bar with Home and More. The collapse choice at 1280 px lasts across page moves and ends at sign-out. The
// seeded user with the longest name is shown in full or shortened with the full name in the accessible name and on
// focus, and no two header items overlap at any width.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { longestNameUser, singleRoleUser } from "../helpers/shell-users";
import { signInAs, signInToShell } from "./support";

const engager = singleRoleUser("engager");
const longest = longestNameUser();

async function isShown(locator: Locator): Promise<boolean> {
  const box = await locator.boundingBox();
  return box !== null && box.width > 1 && box.height > 1;
}

/** Tabs until the element has keyboard focus (so :focus-visible applies as it does for a keyboard user). */
async function tabTo(page: Page, locator: Locator): Promise<void> {
  for (let step = 0; step < 60; step++) {
    await page.keyboard.press("Tab");
    if (await locator.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("Tab never reached the element.");
}

/** The boxes of the header items a person sees, compared two by two. */
async function expectNoHeaderOverlap(page: Page): Promise<void> {
  // F-051: the logo and app name are in the sidebar; the top bar holds the breadcrumb and search instead.
  const ids = ["header-breadcrumb", "header-search", "status-strip", "user-menu-button"];
  const boxes: Array<{ id: string; box: { x: number; y: number; width: number; height: number } }> = [];
  for (const id of ids) {
    const box = await page.getByTestId("shell-header").getByTestId(id).boundingBox();
    if (box && box.width > 0 && box.height > 0) boxes.push({ id, box });
  }
  expect(boxes.length).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].box;
      const b = boxes[j].box;
      const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      expect(overlap, `${boxes[i].id} overlaps ${boxes[j].id}`).toBe(false);
    }
  }
}

test.describe("at 1280 pixels", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("the navigation shows the group and item names", async ({ page }) => {
    await signInToShell(page, engager);
    const navigation = page.getByTestId("shell-navigation");
    for (const title of ["My work", "Relationships", "Engagement", "Insight"]) {
      await expect(navigation.getByRole("heading", { name: title })).toBeVisible();
    }
    for (const item of NAVIGATION_CATALOGUE.filter((entry) => engager.navigationItems.includes(entry.itemKey))) {
      expect(await isShown(page.getByTestId(`nav-item-${item.itemKey}`).locator(".nav-label")), item.itemKey).toBe(true);
    }
  });

  test("collapsing is kept across page moves and cleared after sign-out", async ({ page }) => {
    await signInToShell(page, engager);
    const navigation = page.getByTestId("shell-navigation");
    await page.getByTestId("nav-collapse").click();
    await expect(navigation).toHaveClass(/nav-collapsed/);
    await page.getByTestId("nav-item-stakeholders").click();
    await expect(page.getByTestId("page-title")).toHaveText("Stakeholders");
    await expect(navigation).toHaveClass(/nav-collapsed/);
    await page.goBack();
    await expect(navigation).toHaveClass(/nav-collapsed/);

    await page.getByTestId("user-menu-button").click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await signInAs(page, engager.userPrincipalName);
    await expect(page.getByTestId("hub-content")).toBeVisible();
    await expect(page.getByTestId("shell-navigation")).not.toHaveClass(/nav-collapsed/);
  });
});

test.describe("at 1000 pixels", () => {
  test.use({ viewport: { width: 1000, height: 900 } });

  test("the navigation shows icons; each link keeps its name and shows its label on focus and on hover", async ({ page }) => {
    await signInToShell(page, engager);
    const items = NAVIGATION_CATALOGUE.filter((entry) => engager.navigationItems.includes(entry.itemKey));
    for (const item of items) {
      const link = page.getByTestId(`nav-item-${item.itemKey}`);
      await expect(link).toHaveAccessibleName(item.title);
      expect(await isShown(link.locator(".nav-icon")), `${item.itemKey} icon`).toBe(true);
      expect(await isShown(link.locator(".nav-label")), `${item.itemKey} label hidden at rest`).toBe(false);
    }
    const stakeholders = page.getByTestId("nav-item-stakeholders");
    await stakeholders.focus();
    expect(await isShown(stakeholders.locator(".nav-label")), "label on focus").toBe(true);
    await page.getByTestId("page-title").focus();
    const interactions = page.getByTestId("nav-item-interactions");
    await interactions.hover();
    expect(await isShown(interactions.locator(".nav-label")), "label on hover").toBe(true);
  });
});

test.describe("at 375 pixels", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("a bottom bar with Home and More replaces the navigation, and More opens the allowed items", async ({ page }) => {
    await signInToShell(page, engager);
    await expect(page.getByTestId("shell-navigation")).toBeHidden();
    const bar = page.getByRole("navigation", { name: "Quick" });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole("link", { name: "Home" })).toBeVisible();
    await bar.getByRole("button", { name: "More" }).click();
    const panel = page.getByTestId("more-panel");
    await expect(panel).toBeVisible();
    const keys = await panel.locator("[data-testid^='nav-item-']").evaluateAll((links) => links.map((link) => (link.getAttribute("data-testid") ?? "").replace("nav-item-", "")));
    expect(keys).toEqual(engager.navigationItems);
    await panel.getByTestId("nav-item-stakeholders").click();
    await expect(page.getByTestId("page-title")).toHaveText("Stakeholders");
    await expect(panel).toBeHidden();
  });
});

for (const width of [1280, 1000, 375]) {
  test.describe(`the longest seeded name at ${width} pixels`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("shows in full or shortened with the full name in the accessible name and on focus; header items never overlap", async ({ page }) => {
      await signInToShell(page, longest);
      const button = page.getByTestId("user-menu-button");
      await expect(button).toHaveAccessibleName(`User menu, ${longest.displayName}`);
      const name = button.locator(".user-menu-name");
      await expect(name).toHaveText(longest.displayName);
      await expectNoHeaderOverlap(page);

      await tabTo(page, button);
      const cut = await name.evaluate((element) => element.scrollWidth > element.clientWidth);
      expect(cut, "the whole name shows on focus").toBe(false);
      await expectNoHeaderOverlap(page);
    });
  });
}
