// F-051 T008 (TS-05; FR-016, FR-034 to FR-036, FR-038, FR-046 to FR-048; SC-016): the themed frame in a browser.
// Colours are compared with the tokens in force, so the same checks run under the second brand
// (`npm run test:e2e:second-brand`). Header controls and group storage are covered in tests/unit/shell.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showInBrowser } from "./design-screens";
import { moveTo, signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown } from "./support";

const USER = DESIGN_SCREENS.find((screen) => screen.id === "register-stakeholder-list")!.user!;

async function signIn(page: Page): Promise<void> {
  await page.goto("/");
  await signInAsSeeded(page, USER);
  await acceptPrivacyNoticeIfShown(page);
}

/** A colour token as the `rgb(r, g, b)` text a browser reports. */
async function tokenColour(page: Page, property: string): Promise<string> {
  const hex = await page.evaluate((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), property);
  const [r, g, b] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

const sidebar = (page: Page) => page.locator(".shell-sidebar");

test.describe("at 1280 pixels", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("the sidebar is the brand colour, every item has an icon and the current one is marked", async ({ page }) => {
    await signIn(page);
    await moveTo(page, "/stakeholders");
    await expect(sidebar(page)).toHaveCSS("background-color", await tokenColour(page, "--component-sidebar-background"));
    await expect(sidebar(page).getByTestId("shell-app-name")).toBeVisible();
    const items = sidebar(page).locator("[data-testid^='nav-item-']");
    await expect(sidebar(page).locator("[data-testid^='nav-item-'] .nav-icon svg")).toHaveCount(await items.count());
    const current = page.getByTestId("nav-item-stakeholders");
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(current).toHaveCSS("background-color", await tokenColour(page, "--component-sidebar-current-background"));
  });

  test("a group closes and opens from the keyboard", async ({ page }) => {
    await signIn(page);
    const toggle = sidebar(page).getByRole("button", { name: "Relationships" });
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByTestId("nav-item-stakeholders")).toBeHidden();
    await toggle.press("Enter");
    await expect(page.getByTestId("nav-item-stakeholders")).toBeVisible();
  });

  test("the search box opens the command palette, and Ask is a secondary button in the header", async ({ page }) => {
    await signIn(page);
    await expect(page.getByTestId("header-search")).toContainText("Ctrl K");
    await expect(page.getByTestId("header-ask")).toHaveClass(/button-secondary/);
    await page.getByTestId("header-search").click();
    await expect(page.getByTestId("command-palette")).toBeVisible();
  });

  test("the open Ask pane ends inside the window, so its last line can be read", async ({ page }) => {
    await signIn(page);
    await page.getByTestId("header-ask").click();
    const box = (await page.getByTestId("ask-pane").boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
  });

  test("the SIMULATED DATA pill is in view and the page title is the heading colour in the interface family", async ({ page }) => {
    await signIn(page);
    await moveTo(page, "/stakeholders");
    await expect(page.getByTestId("simulated-data-marker")).toBeInViewport();
    const title = page.getByTestId("page-title");
    await expect(title).toHaveCSS("color", await tokenColour(page, "--component-title-text"));
    await expect(title).toHaveCSS("font-family", /^system-ui/);
  });
});

// ----- F-052 T014 (TS-07; FR-005, FR-011, FR-012, FR-015): theme version 3 on the frame -----

/** The width, height and fill of a bar, whether it is an element or an element's ::before. */
const barOf = (element: Locator, pseudo?: "::before") => element.evaluate((node, part) => {
  const style = getComputedStyle(node, part);
  return { width: style.width, height: style.height, fill: style.backgroundColor };
}, pseudo ?? null);

const expectedBar = async (page: Page) => ({ width: "3px", height: "15px", fill: await tokenColour(page, "--component-sidebar-current-bar") });

async function expectSidebarAt(page: Page, width: number, sidebarWidth: number): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await signIn(page);
  await moveTo(page, "/stakeholders");
  await expect(sidebar(page)).toHaveCSS("background-color", await tokenColour(page, "--color-sidebar-background"));
  expect((await sidebar(page).boundingBox())!.width).toBe(sidebarWidth);
  const current = page.getByTestId("nav-item-stakeholders");
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toHaveCSS("font-weight", "500");
  await expect(current).toHaveCSS("font-size", "12px");
  await expect(current).toHaveCSS("color", await tokenColour(page, "--color-sidebar-current-text"));
  await expect(current).toHaveCSS("background-color", await tokenColour(page, "--color-sidebar-current-background"));
  expect(await barOf(current.getByTestId("nav-current-mark"))).toEqual(await expectedBar(page));
}

test("at 1440 the full sidebar has the version 3 type, colours and bar, 264 pixels wide", async ({ page }) => {
  await expectSidebarAt(page, 1440, 264);
});

test("at 1024 the icon rail has the same current mark, 72 pixels wide", async ({ page }) => {
  await expectSidebarAt(page, 1024, 72);
});

test("sidebar words, hover, secondary text and the product mark take their colours", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  const item = page.getByTestId("nav-item-stakeholders");
  await expect(item).toHaveCSS("color", await tokenColour(page, "--color-sidebar-text"));
  await expect(item).toHaveCSS("font-weight", "400");
  await item.hover();
  await expect(item).toHaveCSS("background-color", await tokenColour(page, "--color-sidebar-hover"));
  const muted = await tokenColour(page, "--color-sidebar-muted");
  for (const part of [sidebar(page).locator(".nav-group-toggle").first(), sidebar(page).locator(".sidebar-tagline"), sidebar(page).locator(".sidebar-user-role")]) {
    await expect(part).toHaveCSS("color", muted);
    await expect(part).toHaveCSS("font-size", "11px");
    await expect(part).toHaveCSS("font-weight", "400");
  }
  const mark = sidebar(page).getByTestId("shell-logo");
  const primary = await tokenColour(page, "--color-brand-primary");
  await expect(mark).toHaveCSS("color", primary);
  await expect(mark).toHaveCSS("border-top-color", primary);
});

test("a link and a button in the sidebar show the focus ring colour from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  const ring = await tokenColour(page, "--color-focus-ring");
  // The collapse button is first in the navigation; the next stops are a group button and then a link.
  await page.getByTestId("nav-collapse").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveCSS("outline-color", ring);
  await page.keyboard.press("Tab");
  expect(await page.locator(":focus").evaluate((element) => element.tagName)).toBe("A");
  await expect(page.locator(":focus")).toHaveCSS("outline-color", ring);
});

test("the sign-in card's product mark is drawn in brand primary", async ({ page }) => {
  await page.goto("/");
  const mark = page.getByTestId("sign-in-card").getByTestId("shell-logo");
  await expect(mark).toBeVisible();
  const primary = await tokenColour(page, "--color-brand-primary");
  await expect(mark).toHaveCSS("color", primary);
  await expect(mark).toHaveCSS("border-top-color", primary);
});

test.describe("at 390 pixels", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("on Home the bottom bar marks Home as current, and nothing else changes", async ({ page }) => {
    await signIn(page);
    const bar = page.getByTestId("bottom-bar");
    await expect(bar).toHaveCSS("background-color", await tokenColour(page, "--color-surface"));
    await expect(bar.locator("a, button")).toHaveText(["Home", "Ask", "More"]);
    const home = page.getByTestId("bottom-bar-home");
    await expect(home).toHaveAttribute("aria-current", "page");
    await expect(home).toHaveCSS("font-weight", "500");
    // The current item's own text colour: the heading slate in the package, and the profile's under a second brand, so the
    // words and the tint behind them are always the pair the contrast report checks.
    await expect(home).toHaveCSS("color", await tokenColour(page, "--color-sidebar-current-text"));
    await expect(home).toHaveCSS("background-color", await tokenColour(page, "--color-sidebar-current-background"));
    expect(await barOf(home, "::before")).toEqual(await expectedBar(page));
    const more = page.getByTestId("bottom-bar-more");
    await expect(more).toHaveCSS("font-size", "12px");
    await expect(more).toHaveCSS("font-weight", "400");
    await expect(more).toHaveCSS("color", await tokenColour(page, "--color-text"));
  });

  test("off Home no bottom bar item is current", async ({ page }) => {
    await signIn(page);
    await moveTo(page, "/stakeholders");
    await expect(page.getByTestId("bottom-bar").locator("[aria-current]")).toHaveCount(0);
    const home = page.getByTestId("bottom-bar-home");
    await expect(home).toHaveCSS("font-size", "12px");
    await expect(home).toHaveCSS("font-weight", "400");
    await expect(home).toHaveCSS("color", await tokenColour(page, "--color-text"));
  });

  test("the More panel's current item sits on the pale tint with the bar", async ({ page }) => {
    await signIn(page);
    await page.getByTestId("bottom-bar-more").click();
    const current = page.getByTestId("more-panel").locator("a[aria-current='page']");
    await expect(current).toHaveCSS("background-color", await tokenColour(page, "--color-sidebar-current-background"));
    expect(await barOf(current.getByTestId("nav-current-mark"))).toEqual(await expectedBar(page));
  });
});

test("sign-in is a centred card on the canvas with no sidebar or header (FR-037)", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("sign-in-card");
  await expect(card.getByTestId("shell-logo")).toBeVisible();
  await expect(card.getByText("One trusted place to manage your stakeholder relationships.")).toBeVisible();
  await expect(card.getByRole("button", { name: "Sign in with your organisation account" })).toBeVisible();
  await expect(sidebar(page)).toHaveCount(0);
  await expect(page.getByTestId("header-search")).toHaveCount(0);
  const box = (await card.boundingBox())!;
  const width = page.viewportSize()!.width;
  expect(Math.abs(box.x - (width - box.x - box.width))).toBeLessThan(2);
});

test.describe("narrower screens", () => {
  test("at 1000 pixels the sidebar is a rail of icons", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await signIn(page);
    const box = await sidebar(page).boundingBox();
    expect(box!.width).toBeLessThan(100);
    await expect(page.getByTestId("nav-item-stakeholders")).toBeVisible();
  });

  test("at 375 pixels the bottom bar replaces the sidebar and search is an icon button", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await signIn(page);
    await expect(page.getByTestId("bottom-bar-more")).toBeVisible();
    await expect(page.getByTestId("nav-item-stakeholders").first()).toBeHidden();
    await page.getByTestId("header-search").click();
    await expect(page.getByTestId("command-palette")).toBeVisible();
  });
});

// F-051 T020 (TS-11; FR-056): every menu address that is not built, or not allowed, and an unknown one, is a themed card.
const UNBUILT_PATHS = [
  "/capture-inbox", "/my-commitments", "/priority-map", "/interactions", "/issues", "/positions", "/risks",
  "/accountability", "/dashboards", "/briefings", "/data-quality", "/admin", "/no-such-page",
];

test("each unbuilt, refused and unknown address shows its message in a themed card", async ({ page }) => {
  await signIn(page);
  for (const path of UNBUILT_PATHS) {
    await moveTo(page, path);
    await expect(page.locator(".theme-card").getByTestId("page-message"), path).toBeVisible();
  }
});

test("a long page name never pushes the header onto a second line", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const proving = DESIGN_SCREENS.find((screen) => screen.id === "framework-list")!;
  await page.goto("/");
  await signInAsSeeded(page, proving.user!);
  await acceptPrivacyNoticeIfShown(page);
  await proving.open(page);
  const breadcrumb = (await page.locator(".shell-header .breadcrumb").boundingBox())!;
  const menu = (await page.locator(".shell-header .user-menu > button").boundingBox())!;
  expect(Math.abs(breadcrumb.y + breadcrumb.height / 2 - (menu.y + menu.height / 2))).toBeLessThan(8);
});

// pr feedback 3, finding 3: "Stakeholders" was cut to "Stakeh..." on a laptop. The rendered width is what is checked,
// because the whole word is still in the page's text when the ellipsis hides it.
for (const id of ["register-stakeholder-list", "register-organisation-list", "framework-record", "framework-organisation-page"]) {
  test(`${id}: the breadcrumb shows the page name in full at 1280 pixels`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    // The browser form: the Teams form has no breadcrumb.
    await showInBrowser(page, DESIGN_SCREENS.find((screen) => screen.id === id)!);
    const breadcrumb = page.locator(".shell-header .breadcrumb");
    await expect(breadcrumb.locator("strong")).not.toBeEmpty();
    const hidden = await breadcrumb.evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(hidden, await breadcrumb.innerText()).toBeLessThanOrEqual(0);
  });
}
