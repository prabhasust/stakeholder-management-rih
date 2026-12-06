// T003 part B (F-050 FR-005, FR-009, FR-019, NFR-001, NFR-UX-01, NFR-UX-05, NFR-UX-07, SC-003, SC-006, SIM-PRN-08):
// accessibility of every screen in design-screens.ts, and of the style guide at /design-system, in each value set.
// - axe (WCAG 2.1 AA tags) reports 0 violations.
// - A keyboard walk reaches every control and each one shows the focus ring: the computed outline colour is
//   --color-focus-ring, 3px wide with a 2px offset (the focus tokens, FR-009).
// - At 320 CSS pixels wide nothing needs a sideways scroll, and at 200% zoom no content is lost.
// - The SIMULATED DATA tag stays in view at 1200, 1000 and 375 CSS pixels, in each density and at 200% zoom.
// It fails now on /design-system (not built until T032) and on the focus ring (the token is not set until T007).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, reshowScreen, showScreen,VALUE_SETS, type DesignScreen } from "./design-screens";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const STYLE_GUIDE_PATH = "/design-system";

/** The style guide as one more screen: opened by address, so it is photographed and scanned like the rest. */
const STYLE_GUIDE: DesignScreen = {
  id: "style-guide",
  feature: "F-014",
  user: DESIGN_SCREENS.find((screen) => screen.user !== null)!.user,
  open: async (page) => {
    await page.evaluate((path) => {
      window.history.pushState({}, "", path);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, STYLE_GUIDE_PATH);
    await expect(page.getByRole("heading", { name: "Design system", exact: true })).toBeVisible();
  },
};

const SCREENS = [...DESIGN_SCREENS, STYLE_GUIDE];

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

for (const screen of SCREENS) {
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
