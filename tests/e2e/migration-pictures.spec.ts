// F-033 T098 (TS-38; NFR-UX-01, NFR-005): the review pictures for the G5 pack. Every screen and state of UI-01 to UI-10 (tests/e2e/
// migration-screen-list.ts) at 1440 by 900 and 390 by 844, each in the light, dark and contrast sets, written to
// specs/033-migration-import-and-knowledge/evidence/pictures/<screen>-<set>-<width>.png.
// Run with MIGRATION_SHOTS=take; without it the taking tests are skipped, so a normal run writes nothing. The last test always runs:
// it fails when a picture is missing, or when a screen has no row in evidence/pictures/differences.md (the reviewer's comparison with
// design/design-system.md: a screen that differs is described, a screen that matches says "none"). Synthetic data only.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { TEAMS_HOST_KEY, TEAMS_THEME_KEY } from "../../apps/web/src/shared/shell/browser-marks";
import { resetRecords } from "./framework-support";
import { MIGRATION_SCREENS, NEEDS_PEOPLE, prepareRehearsal } from "./migration-screen-list";

const folder = "specs/033-migration-import-and-knowledge/evidence/pictures";
const SIZES = [[1440, 900], [390, 844]] as const;
const SETS = ["light", "dark", "contrast"] as const;
const taking = process.env.MIGRATION_SHOTS === "take";
const peopleSynced = () => process.env.SRIH_E2E_PEOPLE_SYNCED === "on";

test.use({ actionTimeout: 20_000 });

async function shoot(page: Page, name: string, set: string): Promise<void> {
  mkdirSync(folder, { recursive: true });
  // A loading state is held on purpose, so the network never goes quiet: wait a short while, then take it as it is.
  await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined);
  await page.waitForTimeout(400);
  await page.mouse.move(0, 0);
  // A phone shows little above the fold, so its pictures take the whole page; a dialog is shot as seen.
  const wholePage = page.viewportSize()!.width < 768 && (await page.getByRole("dialog").count()) === 0;
  await page.screenshot({ path: `${folder}/${name}-${set}-${page.viewportSize()!.width}.png`, animations: "disabled", fullPage: wholePage });
}

test.describe("taking the pictures", () => {
  test.skip(!taking, "Set MIGRATION_SHOTS=take to take the review pictures.");
  test.beforeAll(async ({ browser }) => {
    test.setTimeout(900_000);
    await prepareRehearsal(browser);
  });
  test.afterAll(async ({ request }) => { await resetRecords(request); });

  for (const [width, height] of SIZES) {
    for (const set of SETS) {
      test.describe(`${set} at ${width} px`, () => {
        test.use({ viewport: { width, height } });
        for (const screen of MIGRATION_SCREENS) {
          test(`${screen.id}`, async ({ page }) => {
            test.skip(NEEDS_PEOPLE(screen) && !peopleSynced(), "The participant is found by name: run with a migration spec named, or MIGRATION_E2E=on.");
            // A browser frame shows light only (F-010 FR-028); the other sets are worn as Teams does.
            await page.addInitScript(([hostKey, themeKey, value]) => {
              if (value !== "light") { window.sessionStorage.setItem(hostKey, "teams"); window.sessionStorage.setItem(themeKey, value); }
            }, [TEAMS_HOST_KEY, TEAMS_THEME_KEY, set]);
            await screen.open(page);
            await expect(screen.ready(page)).toBeVisible();
            await shoot(page, screen.id, set);
          });
        }
      });
    }
  }
});

test("every screen and state has its pictures, and the comparison with the design system names every screen", () => {
  const missing: string[] = [];
  for (const screen of MIGRATION_SCREENS) {
    for (const set of SETS) for (const [width] of SIZES) {
      if (!existsSync(`${folder}/${screen.id}-${set}-${width}.png`)) missing.push(`${screen.id}-${set}-${width}.png`);
    }
  }
  expect(missing, "pictures missing: take them with MIGRATION_SHOTS=take").toEqual([]);
  const differences = existsSync(`${folder}/differences.md`) ? readFileSync(`${folder}/differences.md`, "utf8") : "";
  const unrecorded = MIGRATION_SCREENS.filter((screen) => !new RegExp(`^\\|\\s*${screen.id}\\s*\\|[^|]+\\|\\s*\\S`, "m").test(differences)).map((screen) => screen.id);
  expect(unrecorded, "screens with no row in differences.md (a matching screen says none)").toEqual([]);
});
