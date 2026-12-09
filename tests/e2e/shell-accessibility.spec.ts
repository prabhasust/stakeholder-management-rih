// T068 (F-010 FR-020, NFR-UX-01, NFR-UX-05, SC-004): the shell meets WCAG 2.1 AA from the first screen.
// axe (wcag2a, wcag2aa, wcag21a, wcag21aa) finds no violation on every page kind that exists after Phase 5, at 1280 and
// 1000 pixels in the light theme; the keyboard walk follows the frame's order with a visible focus indicator.
// The other widths, the dark and contrast themes and the hub-unavailable page are in T107.
//
// Signs in as a seeded Engager from the reviewed seed (T042, tests/helpers/shell-users.ts).
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectSignedInAs, HOME_GREETING, hubUser, hubUserName, noHubGroupUser, signInAs } from "./support";

const profilePath = process.env.SRIH_PROFILE ?? "tests/fixtures/environment-profiles/simulated.json";
const APP_NAME: string = JSON.parse(readFileSync(profilePath, "utf8")).shell.appName.value;

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  // Each finding names the rule, the element and axe's reason, so a failure says what to fix.
  const findings = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}: ${node.failureSummary ?? violation.help}`),
  );
  expect(findings).toEqual([]);
}

async function signInAsEngager(page: Page): Promise<void> {
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);
}

const PAGES = [
  ["home", "/", "Home"],
  // F-014 built Stakeholders (CR-F014-03) and F-025 builds Priority map (CR-F025-05); Issues is still not built and has the same roles.
  ["not-ready-yet", "/issues", "Issues"],
  ["refused", "/admin", "Admin"],
  ["not-found", "/no-such-page", "Page not found"],
] as const;

for (const width of [1280, 1000]) {
  test.describe(`at ${width} pixels, light theme`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const [kind, path, title] of PAGES) {
      test(`the ${kind} page has no axe violation, one h1 and the tab title '${title} – app'`, async ({ page }) => {
        await signInAsEngager(page);
        await page.goto(path);
        // F-051 FR-039: Home's h1 is the greeting; its tab title still says Home.
        await expect(page.getByTestId("page-title")).toHaveText(kind === "home" ? HOME_GREETING : title);
        await expect(page.locator("h1")).toHaveCount(1);
        await expect(page).toHaveTitle(new RegExp(`^${title} – `));
        await expectNoViolations(page);
      });
    }

    test("the user menu, open, has no axe violation", async ({ page }) => {
      await signInAsEngager(page);
      await page.getByTestId("user-menu-button").click();
      await expect(page.getByTestId("user-menu")).toBeVisible();
      await expectNoViolations(page);
    });

    test("the sign-in page and the sign-in message have no axe violation", async ({ page }) => {
      await page.goto("/");
      await expectNoViolations(page);
      await signInAs(page, noHubGroupUser);
      await expect(page.getByText(/does not have access to the hub/)).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

test.describe("keyboard", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("the first Tab stop is 'Skip to main content' and it moves focus to main", async ({ page }) => {
    await signInAsEngager(page);
    await page.goto("/");
    await expect(page.getByTestId("page-title")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("skip-link")).toBeFocused();
    await expect(page.getByTestId("skip-link")).toHaveText("Skip to main content");
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("Tab goes header, navigation, page area, footer, with a visible focus indicator, and never gets stuck", async ({ page }) => {
    await signInAsEngager(page);
    await page.goto("/");
    await expect(page.getByTestId("page-title")).toBeVisible();
    const regions: string[] = [];
    let unchangedFocus = 0;
    let lastFocus = "";
    for (let step = 0; step < 40; step++) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (!element || element === document.body) return null;
        const region = element.closest("header, nav, main, footer");
        const focused = getComputedStyle(element).outlineStyle;
        return {
          id: element.outerHTML.slice(0, 80),
          region: region ? region.tagName.toLowerCase() : "none",
          outline: focused,
        };
      });
      if (!focus) break;
      expect(focus.outline, `focus indicator on ${focus.id}`).not.toBe("none");
      if (regions[regions.length - 1] !== focus.region) regions.push(focus.region);
      unchangedFocus = focus.id === lastFocus ? unchangedFocus + 1 : 0;
      expect(unchangedFocus, "focus is not trapped").toBeLessThan(2);
      lastFocus = focus.id;
      if (focus.region === "footer" && regions.includes("main")) break;
    }
    // The skip link sits outside the regions; then the header, the main navigation, the page area and the footer.
    expect(regions.filter((region) => region !== "none")).toEqual(["header", "nav", "main", "footer"]);
  });

  test("after a page change focus is on the new h1, and the tab title names the page and the app", async ({ page }) => {
    await signInAsEngager(page);
    await page.getByTestId("nav-item-stakeholders").click();
    await expect(page.getByTestId("page-title")).toBeFocused();
    await expect(page).toHaveTitle(`Stakeholders – ${APP_NAME}`);
    await page.goBack();
    await expect(page.getByTestId("page-title")).toHaveText(HOME_GREETING);
    await expect(page.getByTestId("page-title")).toBeFocused();
  });

  test("Escape closes the user menu and returns focus to its button", async ({ page }) => {
    await signInAsEngager(page);
    await page.getByTestId("user-menu-button").click();
    await expect(page.getByTestId("user-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("user-menu")).toHaveCount(0);
    await expect(page.getByTestId("user-menu-button")).toBeFocused();
  });
});
