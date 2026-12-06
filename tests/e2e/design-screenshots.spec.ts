// T003 / T005 / T034 (F-050 FR-046, SC-014): one screenshot of every screen in design-screens.ts, in light, dark and
// contrast. Run with DESIGN_SHOTS=before (T005, before any theme code) or DESIGN_SHOTS=after (T034). The images go to
// specs/050-design-system-and-modern/evidence/<before|after>/<screen-id>.<set>.png for the G5 pack.
// The spec fails if the number of files is not screens x 3, so a screen that cannot be reached is a failure and never
// a missing picture.
import { mkdirSync, readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { DESIGN_SCREENS, showScreen, VALUE_SETS } from "./design-screens";

const stage = process.env.DESIGN_SHOTS;
const folder = `specs/050-design-system-and-modern/evidence/${stage}`;

test.use({ viewport: { width: 1280, height: 900 } });
test.describe.configure({ mode: "serial" });

test.skip(stage !== "before" && stage !== "after", "Set DESIGN_SHOTS=before or DESIGN_SHOTS=after to take the evidence pictures.");

for (const screen of DESIGN_SCREENS) {
  for (const set of VALUE_SETS) {
    test(`${stage}: ${screen.id} in ${set}`, async ({ page }) => {
      mkdirSync(folder, { recursive: true });
      await showScreen(page, screen, set);
      await page.screenshot({ path: `${folder}/${screen.id}.${set}.png`, fullPage: true });
    });
  }
}

test(`${stage}: one picture for every screen in every set`, () => {
  const written = readdirSync(folder).filter((name) => name.endsWith(".png"));
  expect(written.length, `${written.length} files written, expected ${DESIGN_SCREENS.length * VALUE_SETS.length}`).toBe(DESIGN_SCREENS.length * VALUE_SETS.length);
});
