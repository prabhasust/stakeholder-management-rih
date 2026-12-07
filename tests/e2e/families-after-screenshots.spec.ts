// F-051 T035 (TS-19; FR-044, SC-017): the after pictures. Every entry of the screen list at 1280 by 800 in the light
// set, as a browser shows it, and four of them in the dark and contrast sets. Run with FAMILIES_SHOTS=after; without
// it every test here is skipped, so a normal run writes nothing. Synthetic data only.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showInBrowser, showScreen, type DesignScreen } from "./design-screens";

const folder = "specs/051-design-system-families-for/evidence/after";
const ALSO_DARK_AND_CONTRAST = ["shell-home", "shell-sign-in", "register-stakeholder-list", "register-person-page"];

test.skip(process.env.FAMILIES_SHOTS !== "after", "Set FAMILIES_SHOTS=after to take the after pictures.");
test.use({ viewport: { width: 1280, height: 800 } });
test.describe.configure({ mode: "serial" });

const pathOf = (screen: DesignScreen, set: string) => `${folder}/${screen.id}-${set}.png`;

async function shoot(page: Page, screen: DesignScreen, set: string): Promise<void> {
  // Lists, Home's cards and a record page fill in after their title shows: wait for the loading bars to go, then a
  // moment for what follows. Not "network idle", because some entries hold a request open on purpose.
  await expect(page.getByTestId("page-area").getByTestId("skeleton")).toHaveCount(0, { timeout: 20_000 });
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

for (const set of ["dark", "contrast"] as const) {
  for (const id of ALSO_DARK_AND_CONTRAST) {
    test(`after: ${id} in ${set}`, async ({ page }) => {
      const screen = DESIGN_SCREENS.find((entry) => entry.id === id)!;
      await showScreen(page, screen, set);
      await shoot(page, screen, set);
    });
  }
}

test("every entry has its picture", () => {
  const wanted = [
    ...DESIGN_SCREENS.map((screen) => pathOf(screen, "light")),
    ...DESIGN_SCREENS.filter((screen) => ALSO_DARK_AND_CONTRAST.includes(screen.id)).flatMap((screen) => [pathOf(screen, "dark"), pathOf(screen, "contrast")]),
  ];
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
