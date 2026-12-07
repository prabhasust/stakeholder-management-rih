// T003 part B (F-050 FR-005, FR-009, FR-019, NFR-001, NFR-UX-01, NFR-UX-05, NFR-UX-07, SC-003, SC-006, SIM-PRN-08):
// accessibility of every screen in design-screens.ts (the style guide is one of them), in each value set.
// - axe (WCAG 2.1 AA tags) reports 0 violations.
// - A keyboard walk reaches every control and each one shows the focus ring: the computed outline colour is
//   --color-focus-ring, 2px wide with a 2px offset (the focus tokens, FR-009).
// - At 320 CSS pixels wide nothing needs a sideways scroll, and at 200% zoom no content is lost.
// - The SIMULATED DATA tag stays in view at 1200, 1000 and 375 CSS pixels, in each density and at 200% zoom.
// It fails now on /design-system (not built until T032) and on the focus ring (the token is not set until T007).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, reshowScreen, showScreen, VALUE_SETS } from "./design-screens";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** Presses Tab up to `limit` times and returns the focused elements' focus styles, in order. */
async function walkWithKeyboard(page: Page, limit: number) {
  const seen: Array<{ label: string; inSidebar: boolean; outlineColor: string; outlineWidth: string; outlineOffset: string }> = [];
  for (let press = 0; press < limit; press += 1) {
    await page.keyboard.press("Tab");
    const style = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return null;
      const computed = getComputedStyle(element);
      return {
        label: element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40) ?? element.tagName,
        inSidebar: element.closest(".shell-sidebar") !== null,
        outlineColor: computed.outlineColor,
        outlineWidth: computed.outlineWidth,
        outlineOffset: computed.outlineOffset,
      };
    });
    if (style) seen.push(style);
  }
  return seen;
}

/** A hex token value as the `rgb(r, g, b)` text a browser reports for a computed colour. */
function asRgb(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

test.use({ viewport: { width: 1280, height: 900 } });

for (const screen of DESIGN_SCREENS) {
  for (const set of VALUE_SETS) {
    test.describe(`${screen.id} in ${set}`, () => {
      test("axe reports no WCAG 2.1 AA violation", async ({ page }) => {
        await showScreen(page, screen, set);
        const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(result.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
      });

      // F-051 theme version 2: the ring is 2px, and on the deep green sidebar it takes the sidebar's light text colour,
      // because the brand colour would not show there.
      test("every focused control shows the focus ring: token colour, 2px wide, 2px offset", async ({ page }) => {
        await showScreen(page, screen, set);
        const token = (name: string) => page.evaluate((property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(), name);
        const ring = await token("--color-focus-ring");
        const sidebarRing = await token("--component-sidebar-text");
        expect(ring, "the token --color-focus-ring is set").toMatch(/^#[0-9a-f]{6}$/i);
        const walked = await walkWithKeyboard(page, 12);
        if (screen.nothingToFocus) {
          // The claim is checked, not trusted: no enabled control is on the screen, so the walk finds none.
          await expect(page.locator("a[href], button:enabled, input:enabled, select:enabled, textarea:enabled")).toHaveCount(0);
          expect(walked).toEqual([]);
          return;
        }
        expect(walked.length, "the keyboard reaches at least one control").toBeGreaterThan(0);
        for (const focused of walked) {
          expect(focused.outlineColor, focused.label).toBe(asRgb(focused.inSidebar ? sidebarRing : ring));
          expect(focused.outlineWidth, focused.label).toBe("2px");
          expect(focused.outlineOffset, focused.label).toBe("2px");
        }
      });

      test("reflows at 320 CSS pixels and keeps the SIMULATED DATA tag in view at each width", async ({ page }) => {
        let signedIn = false;
        for (const width of [1200, 1000, 375, 320]) {
          await page.setViewportSize({ width, height: 800 });
          if (!signedIn || screen.user === null) {
            await showScreen(page, screen, set);
            signedIn = true;
          } else {
            await reshowScreen(page, screen, set);
          }
          await expect(page.getByTestId("simulated-data-marker"), `${width}px`).toBeInViewport();
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(overflow, `${width}px needs no sideways scroll`).toBeLessThanOrEqual(0);
        }
      });
    });
  }
}

// F-051 T032 (TS-17; NFR-UX-05, NFR-UX-06): proof that the scan can fail, and the system's forced colours.
test("a planted button with no name fails the axe run", async ({ page }) => {
  await showScreen(page, DESIGN_SCREENS.find((screen) => screen.id === "shell-home")!, "light");
  await page.evaluate(() => { document.querySelector("main")!.appendChild(document.createElement("button")); });
  const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(result.violations.map((violation) => violation.id)).toContain("button-name");
});

test("in forced colours the current menu item is still marked and the status chips still show", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await showScreen(page, DESIGN_SCREENS.find((screen) => screen.id === "register-stakeholder-list")!, "light");
  // Colour is replaced by the system's, so the mark has to be a shape: a bar, a border or an outline.
  const marked = await page.locator(".shell-sidebar [aria-current='page']").evaluate((item) => {
    const shapes = (element: Element, pseudo?: string) => {
      const style = getComputedStyle(element, pseudo);
      return parseFloat(style.borderLeftWidth) > 0 || (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || (pseudo !== undefined && style.content !== "none" && parseFloat(style.width) > 0);
    };
    return shapes(item) || shapes(item, "::before");
  });
  expect(marked).toBe(true);
  await expect(page.getByTestId("status-pill").first()).toBeVisible();
  await expect(page.getByTestId("status-pill").first()).not.toHaveText("");
});

test.describe("density and zoom", () => {
  test("the SIMULATED DATA tag is in view in compact density and at 200% zoom", async ({ page }) => {
    await page.addInitScript(() => window.sessionStorage.setItem("srih.density", "compact"));
    await showScreen(page, DESIGN_SCREENS.find((screen) => screen.user !== null)!, "light");
    await expect(page.getByTestId("simulated-data-marker")).toBeInViewport();
    // 200% zoom is half the CSS pixels in the same window: 640 wide is the 1280 window at 200%.
    await page.setViewportSize({ width: 640, height: 450 });
    await expect(page.getByTestId("simulated-data-marker")).toBeInViewport();
    await expect(page.getByTestId("page-area")).toBeVisible();
  });
});
