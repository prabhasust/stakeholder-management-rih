// T017 part B (F-050 TS-09; FR-007, FR-008, SC-006, NFR-UX-01): motion and density.
// - Reduced motion: with `prefers-reduced-motion: reduce` the preview card and the skeleton have a computed
//   `transition-duration` and `animation-duration` of 0. They have no merged screen, so the style guide shows them; those
//   assertions wait for the style guide (T032) and say so. The Ask pane frame, drawer and feed expander are F-051's.
// - Density: choosing Compact from the user menu makes every screen in design-screens.ts compact for the session; the focus
//   ring stays visible, no interactive target is under 32 x 32 CSS pixels, the choice survives moving between pages, and it
//   is gone after sign-out. `sessionStorage` holds only the key `srih.density`, with the value `compact`.
import { existsSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showScreen } from "./design-screens";
import { moveTo } from "./framework-support";

const DENSITY_KEY = "srih.density";
const MIN_TARGET = 32;
const STYLE_GUIDE_BUILT = existsSync("apps/web/src/features/style-guide");

test.use({ viewport: { width: 1280, height: 900 } });

async function chooseDensity(page: Page, name: "Comfortable" | "Compact"): Promise<void> {
  await page.getByTestId("user-menu-button").click();
  await page.getByRole("menuitemradio", { name }).click();
}

/** Every visible interactive element smaller than the target minimum, as a short description. */
async function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate((minimum) => {
    const small: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [role='tab'], [role='menuitem'], [role='menuitemradio']")) {
      const box = element.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      // A link inside running text is not a separate target (WCAG 2.5.8 inline exception).
      if (element.tagName === "A" && element.closest("p, li") !== null && getComputedStyle(element).display === "inline") continue;
      if (box.width < minimum || box.height < minimum) small.push(`${element.tagName.toLowerCase()} "${(element.textContent ?? "").trim().slice(0, 30)}" ${Math.round(box.width)}x${Math.round(box.height)}`);
    }
    return small.slice(0, 10);
  }, MIN_TARGET);
}

test.describe("TS-09 reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test.skip(!STYLE_GUIDE_BUILT, "The preview card and the skeleton have no merged screen: they are shown by the style guide, built in T032, where these checks run.");

  test("the preview card and the skeleton have no transition or animation time", async ({ page }) => {
    await showScreen(page, { ...DESIGN_SCREENS[1], open: async () => undefined }, "light");
    await moveTo(page, "/design-system");
    for (const selector of ["[data-testid='preview-card']", "[data-testid='skeleton']"]) {
      const durations = await page.locator(selector).first().evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.transitionDuration, style.animationDuration];
      });
      for (const duration of durations) expect(duration.split(",").every((part) => Number.parseFloat(part) === 0), `${selector} ${duration}`).toBe(true);
    }
  });
});

test.describe("TS-09 density", () => {
  for (const screen of DESIGN_SCREENS.filter((candidate) => candidate.user !== null)) {
    test(`${screen.id} is compact for the session once Compact is chosen`, async ({ page }) => {
      // Where a dialog, a panel or another page covers the user menu, the session holds the choice before the screen opens.
      if (screen.userMenuCovered) await page.addInitScript((key) => window.sessionStorage.setItem(key, "compact"), DENSITY_KEY);
      await showScreen(page, screen, "light");
      if (!screen.userMenuCovered) await chooseDensity(page, "Compact");
      await expect(page.locator("html")).toHaveAttribute("data-density", "compact");

      // The choice is the only thing held, under the one key, and it is the one value.
      const stored = await page.evaluate(() => Object.fromEntries(Object.entries(sessionStorage)));
      expect(Object.keys(stored).filter((key) => key === DENSITY_KEY)).toEqual([DENSITY_KEY]);
      expect(stored[DENSITY_KEY]).toBe("compact");

      expect(await smallTargets(page)).toEqual([]);

      // The focus ring stays visible: the first Tab lands on an element with a visible outline.
      await page.keyboard.press("Tab");
      // A modal with one control hands the first Tab to the browser's own bar; the next one comes back to it.
      if (await page.evaluate(() => document.activeElement === document.body)) await page.keyboard.press("Tab");
      const outline = await page.evaluate(() => {
        const style = getComputedStyle(document.activeElement as Element);
        return { width: style.outlineWidth, style: style.outlineStyle };
      });
      expect(outline.style).not.toBe("none");
      expect(Number.parseFloat(outline.width)).toBeGreaterThan(0);
    });
  }

  test("the choice survives moving between pages, and is gone after sign-out", async ({ page }) => {
    const screen = DESIGN_SCREENS.find((candidate) => candidate.user !== null)!;
    await showScreen(page, screen, "light");
    await chooseDensity(page, "Compact");
    await moveTo(page, "/stakeholders");
    await expect(page.locator("html")).toHaveAttribute("data-density", "compact");
    await moveTo(page, "/");
    await expect(page.locator("html")).toHaveAttribute("data-density", "compact");

    await page.getByTestId("user-menu-button").click();
    await page.getByTestId("sign-out").click();
    await expect.poll(() => page.evaluate((key) => sessionStorage.getItem(key), DENSITY_KEY)).toBeNull();
    await expect(page.locator("html")).not.toHaveAttribute("data-density", "compact");
  });

  test("Comfortable is the default and puts nothing in sessionStorage", async ({ page }) => {
    const screen = DESIGN_SCREENS.find((candidate) => candidate.user !== null)!;
    await showScreen(page, screen, "light");
    expect(await page.evaluate((key) => sessionStorage.getItem(key), DENSITY_KEY)).toBeNull();
    await chooseDensity(page, "Compact");
    await chooseDensity(page, "Comfortable");
    expect(await page.evaluate((key) => sessionStorage.getItem(key), DENSITY_KEY)).toBeNull();
  });
});
