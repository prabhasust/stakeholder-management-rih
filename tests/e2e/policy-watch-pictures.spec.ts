// F-045 T104 (T-PIC-01; P21, FR-003, FR-010): the review pictures of W1 to W5 for the G5 pack. Each state the started system can bring up (policy-watch-screens.ts) at
// 1440 x 900, 1024 x 768 and 390 x 844 in the light set, and at 1440 and 390 in the dark and contrast sets, as seeded users, written to
// specs/045-policy-and-consultation-watch/evidence/pictures/<state>-<set>-<width>.png.
// Run with POLICY_WATCH_SHOTS=take; without it the taking tests are skipped, so a normal run writes nothing. The last test always runs: it fails when a picture is
// missing, or when `evidence/pictures.md` has no row for a state (the reviewer's comparison with design/design-system.md: a state that differs is described, one that
// matches says "none"; a state no system can bring up says "not taken" with the reason). The first run, before the pictures exist, fails only for the missing pictures.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { TEAMS_HOST_KEY, TEAMS_THEME_KEY } from "../../apps/web/src/shared/shell/browser-marks";
import { NOT_REACHABLE, signInAndOpen, WATCH_SCREENS } from "./policy-watch-screens";

const folder = "specs/045-policy-and-consultation-watch/evidence/pictures";
const notes = "specs/045-policy-and-consultation-watch/evidence/pictures.md";
// Taking is asked for with POLICY_WATCH_SHOTS=take, or by a file named TAKE in the pictures folder (for a shell that cannot set the variable); delete the file after.
const taking = process.env.POLICY_WATCH_SHOTS === "take" || existsSync(`${folder}/TAKE`);

/** The sizes of each set: light at all three, dark and contrast at the widest and the narrowest. */
const SIZES: Record<string, ReadonlyArray<readonly [number, number]>> = {
  light: [[1440, 900], [1024, 768], [390, 844]],
  dark: [[1440, 900], [390, 844]],
  contrast: [[1440, 900], [390, 844]],
};

async function shoot(page: Page, name: string, set: string): Promise<void> {
  mkdirSync(folder, { recursive: true });
  await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined);
  await page.waitForTimeout(400);
  await page.mouse.move(0, 0);
  const wholePage = page.viewportSize()!.width < 768 && (await page.getByRole("dialog").count()) === 0;
  await page.screenshot({ path: `${folder}/${name}-${set}-${page.viewportSize()!.width}.png`, animations: "disabled", fullPage: wholePage });
}

test.describe("taking the pictures", () => {
  test.skip(!taking, "Set POLICY_WATCH_SHOTS=take to take the review pictures.");
  for (const [set, sizes] of Object.entries(SIZES)) {
    for (const [width, height] of sizes) {
      test.describe(`${set} at ${width} px`, () => {
        test.use({ viewport: { width, height } });
        for (const screen of WATCH_SCREENS) {
          test(screen.id, async ({ page }) => {
            // A browser frame shows light only (F-010 FR-028); the other sets are worn as Teams does.
            await page.addInitScript(([hostKey, themeKey, value]) => {
              if (value !== "light") { window.sessionStorage.setItem(hostKey, "teams"); window.sessionStorage.setItem(themeKey, value); }
            }, [TEAMS_HOST_KEY, TEAMS_THEME_KEY, set]);
            await signInAndOpen(page, screen);
            await shoot(page, screen.id, set);
          });
        }
      });
    }
  }
});

test("every state has its pictures, and the comparison names every state and every state no system can bring up", () => {
  const missing: string[] = [];
  for (const screen of WATCH_SCREENS) {
    for (const [set, sizes] of Object.entries(SIZES)) {
      for (const [width] of sizes) if (!existsSync(`${folder}/${screen.id}-${set}-${width}.png`)) missing.push(`${screen.id}-${set}-${width}.png`);
    }
  }
  expect(missing, "pictures missing: take them with POLICY_WATCH_SHOTS=take").toEqual([]);
  const text = existsSync(notes) ? readFileSync(notes, "utf8") : "";
  const unrecorded = [...WATCH_SCREENS.map((screen) => screen.id), ...NOT_REACHABLE]
    .filter((state) => !new RegExp(`^\\|\\s*${state}\\s*\\|[^|]+\\|\\s*\\S`, "m").test(text));
  expect(unrecorded, "states with no row in evidence/pictures.md (a matching state says none; one that cannot be brought up says not taken)").toEqual([]);
});
