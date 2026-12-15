// F-051 T035 (TS-19; FR-044, SC-017): the after pictures. Every entry of the screen list at 1280 by 800 in the light
// set, as a browser shows it, four of them in the dark and contrast sets, and the Ask pane at 1440 by 900 and 390 by
// 844. Run with FAMILIES_SHOTS=after; without it every test here is skipped, so a normal run writes nothing.
// Synthetic data only.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { DESIGN_SCREENS, showInBrowser, waitUntilLoaded, type DesignScreen } from "./design-screens";

const folder = "specs/051-design-system-families-for/evidence/after";
const ALSO_DARK_AND_CONTRAST = ["shell-home", "shell-sign-in", "register-stakeholder-list", "register-person-page"];

test.skip(process.env.FAMILIES_SHOTS !== "after", "Set FAMILIES_SHOTS=after to take the after pictures.");
test.use({ viewport: { width: 1280, height: 800 } });
test.describe.configure({ mode: "serial" });

const pathOf = (screen: DesignScreen, set: string) => `${folder}/${screen.id}-${set}.png`;

async function shoot(page: Page, screen: DesignScreen, set: string): Promise<void> {
  // Lists, Home's cards and a record page fill in after their title shows: wait for the loading bars to go, then a
  // moment for what follows. Not "network idle", because some entries hold a request open on purpose.
  await waitUntilLoaded(page, screen);
  await page.waitForTimeout(800);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: pathOf(screen, set), animations: "disabled" });
}

test.beforeAll(() => mkdirSync(folder, { recursive: true }));

for (const screen of DESIGN_SCREENS) {
  test(`after: ${screen.id} in light`, async ({ page }) => {
    await showInBrowser(page, screen);
    await shoot(page, screen, "light");
  });
}

/**
 * Puts a value set on a page already showing in the browser frame. The app draws dark and contrast only inside a Teams
 * tab (F-010 FR-028), so the picture applies the same token values the app would, with the app's own function. The
 * simulated profile overrides no token.
 */
async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

for (const set of ["dark", "contrast"] as const) {
  for (const id of ALSO_DARK_AND_CONTRAST) {
    test(`after: ${id} in ${set}`, async ({ page }) => {
      const screen = DESIGN_SCREENS.find((entry) => entry.id === id)!;
      await showInBrowser(page, screen);
      await wearValueSet(page, set);
      await shoot(page, screen, set);
    });
  }
}

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  for (const id of ["ask-pane", "ask-pane-answer"]) {
    test(`after: ${id} at ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const screen = DESIGN_SCREENS.find((entry) => entry.id === id)!;
      await showInBrowser(page, screen);
      // The answer sits under the question box: scroll the pane to its end so the picture shows it and its sources.
      if (id === "ask-pane-answer") await page.getByTestId("ask-pane").evaluate((pane) => pane.scrollTo(0, pane.scrollHeight));
      await shoot(page, screen, `${width}x${height}`);
    });
  }
}

test("every entry has its picture", () => {
  const wanted = [
    ...DESIGN_SCREENS.map((screen) => pathOf(screen, "light")),
    ...DESIGN_SCREENS.filter((screen) => ALSO_DARK_AND_CONTRAST.includes(screen.id)).flatMap((screen) => [pathOf(screen, "dark"), pathOf(screen, "contrast")]),
    ...DESIGN_SCREENS.filter((screen) => screen.row === 25).flatMap((screen) => [pathOf(screen, "1440x900"), pathOf(screen, "390x844")]),
  ];
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
