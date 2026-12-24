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
  const seen: Array<{ label: string; ring: string; outlineColor: string; outlineWidth: string; outlineOffset: string }> = [];
  for (let press = 0; press < limit; press += 1) {
    await page.keyboard.press("Tab");
    const style = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return null;
      const computed = getComputedStyle(element);
      // A filter in a filter bar draws its ring round the whole pill, not the select inside it (theme-components.css).
      const pill = element.matches("select") ? element.closest(".filter-bar > .filter-select, .filter-bar-end > .filter-select") : null;
      const ringed = getComputedStyle(pill ?? element);
      return {
        label: element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40) ?? element.tagName,
        // The token as it applies where the control sits: the style guide's preview has its own value set. On the
        // dark sidebar the ring takes the sidebar text colour instead, so it shows (design-system.md 0.8 and 0.9).
        ring: computed.getPropertyValue(element.closest(".shell-sidebar") ? "--component-sidebar-text" : "--color-focus-ring").trim(),
        outlineColor: ringed.outlineColor,
        outlineWidth: ringed.outlineWidth,
        outlineOffset: ringed.outlineOffset,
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

      // F-052 theme version 3: every control takes the 2px ring; inside the navy sidebar its colour is the sidebar text.
      test("every focused control shows the focus ring: token colour, 2px wide, 2px offset", async ({ page }) => {
        await showScreen(page, screen, set);
        const ring = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-focus-ring").trim());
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
          expect(focused.outlineColor, focused.label).toBe(asRgb(focused.ring));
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
          // The tag sits at the head of the page. A screen that scrolls to a lower part is taken back up first.
          if (screen.thenScroll) await page.evaluate(() => window.scrollTo(0, 0));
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
  // Colour is replaced by the system's, so the mark has to be a shape: the bar and an underline.
  const current = page.locator(".shell-sidebar [aria-current='page']");
  await expect(current.locator(".nav-current-mark")).toBeVisible();
  await expect(current).toHaveCSS("text-decoration-line", "underline");
  await expect(page.getByTestId("status-pill").first()).toBeVisible();
  await expect(page.getByTestId("status-pill").first()).not.toHaveText("");
});

// F-052 T025 (TS-11; FR-019, NFR-UX-05, NFR-UX-06): reflow at 200% zoom and reduced motion on every screen, and the
// selected row in forced colours.
test.describe("every screen at 200% zoom with reduced motion", () => {
  // 200% zoom is half the CSS pixels in the same window: 640 x 450 is the 1280 x 900 window. The screen is opened
  // taller, because reaching a control low down would scroll the SIMULATED DATA tag away before showScreen sees it.
  test.use({ viewport: { width: 640, height: 900 }, reducedMotion: "reduce" });

  for (const screen of DESIGN_SCREENS) {
    test(`${screen.id} needs no sideways scroll and nothing moves`, async ({ page }) => {
      await showScreen(page, screen, "light");
      await page.setViewportSize({ width: 640, height: 450 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, "no sideways scroll").toBeLessThanOrEqual(0);
      const moving = await page.evaluate(() => [...document.querySelectorAll("body *")]
        .filter((element) => {
          const style = getComputedStyle(element);
          const takesTime = (list: string) => list.split(",").some((part) => Number.parseFloat(part) > 0);
          return takesTime(style.transitionDuration) || (style.animationName !== "none" && takesTime(style.animationDuration));
        })
        .map((element) => `<${element.tagName.toLowerCase()} class="${element.getAttribute("class") ?? ""}">`));
      expect(moving).toEqual([]);
    });
  }
});

test("in forced colours the selected row is still marked by more than its colour", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await showScreen(page, DESIGN_SCREENS.find((screen) => screen.id === "register-stakeholder-panel")!, "light");
  const selected = page.locator("tr[data-selected]");
  await expect(selected).toHaveAttribute("aria-selected", "true");
  // Forced colours drop fills, so something with a shape has to be left: an outline or a border.
  const shape = await selected.evaluate((row) => [row, ...row.children].some((element) => {
    const style = getComputedStyle(element);
    return (style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0)
      || (style.borderLeftStyle !== "none" && Number.parseFloat(style.borderLeftWidth) > 1);
  }));
  expect(shape).toBe(true);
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
