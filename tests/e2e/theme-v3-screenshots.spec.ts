// F-052 T018 and T027 (TS-15; FR-020, FR-024): the pictures a person compares with design/target.html. Evidence only:
// it runs when THEME_V3_SHOTS is "phase1" (`npm run test:e2e:shots-theme-v3-phase1`) or "after" and is skipped
// otherwise. phase1: the shell, Home, the stakeholder list with its panel (table, and card selected) and the person
// page, in the light set. after: every screen of the list in all three sets. Synthetic data only.
import { mkdirSync } from "node:fs";
import { test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showInBrowser, showScreen, waitUntilLoaded, type DesignScreen, type ValueSet } from "./design-screens";

const round = process.env.THEME_V3_SHOTS;
const folder = `specs/052-theme-version-3-light/evidence/${round}`;

const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const PHASE_1 = ["shell-sign-in", "shell-home", "register-stakeholder-panel", "register-stakeholder-card-selected", "register-person-page"];

const screens = round === "phase1" ? DESIGN_SCREENS.filter((screen) => PHASE_1.includes(screen.id)) : DESIGN_SCREENS;
const sets: ValueSet[] = round === "phase1" ? ["light"] : ["light", "dark", "contrast"];

test.skip(round !== "phase1" && round !== "after", "Set THEME_V3_SHOTS=phase1 or after to take the pictures.");

async function takePicture(page: Page, screen: DesignScreen, set: ValueSet, width: number): Promise<void> {
  // The ordinary browser frame carries the sidebar brand; the other sets are chosen through the Teams frame.
  if (set === "light") await showInBrowser(page, screen);
  else await showScreen(page, screen, set);
  await waitUntilLoaded(page, screen);
  // Cards and panels fill in after their title shows.
  await page.waitForTimeout(600);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `${folder}/${screen.id}-${set}-${width}.png` });
}

for (const viewport of VIEWPORTS) {
  for (const set of sets) {
    for (const screen of screens) {
      test(`${screen.id}, ${set}, ${viewport.width}`, async ({ page }) => {
        mkdirSync(folder, { recursive: true });
        await page.setViewportSize(viewport);
        await takePicture(page, screen, set, viewport.width);
      });
    }
  }
}

// The More panel is part of the shell and exists only on a phone; the "after" round already has it in its list.
test("the More panel at 390", async ({ page }) => {
  test.skip(round !== "phase1", "In the screen list for the other round.");
  await page.setViewportSize(VIEWPORTS[1]);
  await takePicture(page, DESIGN_SCREENS.find((screen) => screen.id === "shell-more-panel")!, "light", 390);
});
