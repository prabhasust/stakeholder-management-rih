// F-023 T082 (TS-28; FR-030): the review pictures. Every risk screen and dialog in the light set, and the register and
// the risk page also in dark and contrast, at 1440 by 900 and 390 by 844. Run with RISK_SHOTS=take; without it every
// test here is skipped, so a normal run writes nothing. Synthetic data only.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { waitUntilLoaded } from "./design-screens";
import { RISK_DIALOGS, RISK_SCREENS } from "./risk-screen-list";
import { openAs, packRisk, riskPage } from "./risk-support";

const folder = "specs/023-risk-and-escalation-register/evidence/screens";
const ALSO_DARK_AND_CONTRAST = ["register-table", "register-matrix", "risk-page"];
const SIZES = [[1440, 900], [390, 844]] as const;

test.skip(process.env.RISK_SHOTS !== "take", "Set RISK_SHOTS=take to take the review pictures.");
test.describe.configure({ mode: "serial" });

const pictureOf = (id: string, set: string, width: number) => `${folder}/${id}-${set}-${width}.png`;

async function shoot(page: Page, path: string): Promise<void> {
  await waitUntilLoaded(page);
  await page.waitForTimeout(800);
  // The closing review must show synthetic people's names, not the placeholder (pr feedback 1).
  await expect(page.locator("body")).not.toContainText("Hub user");
  await page.mouse.move(0, 0);
  // A phone shows little above the fold, so its pictures of screens take the whole page; a dialog is shot as seen.
  const wholePage = page.viewportSize()!.width < 768 && (await page.getByRole("dialog").count()) === 0;
  await page.screenshot({ path, animations: "disabled", fullPage: wholePage });
}

/** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values. */
async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

test.beforeAll(() => mkdirSync(folder, { recursive: true }));

// The table goes last: the local system names internal people only after its directory sync, which a sign-in sets off.
const IN_PICTURE_ORDER = [...RISK_SCREENS].sort((first, second) => Number(first.id === "register-table") - Number(second.id === "register-table"));

for (const [width, height] of SIZES) {
  for (const screen of IN_PICTURE_ORDER) {
    const sets = ALSO_DARK_AND_CONTRAST.includes(screen.id) ? ["light", "dark", "contrast"] as const : ["light"] as const;
    for (const set of sets) {
      test(`${screen.id} in ${set} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await openAs(page, "lead", screen.path());
        await expect(page.getByTestId(screen.testId).first()).toBeVisible();
        if (set !== "light") await wearValueSet(page, set);
        // Home's card sits below the first screenful on a desktop, so the picture scrolls to its end.
        if (screen.id === "home-open-risks") await page.getByTestId(screen.testId).getByRole("link").last().scrollIntoViewIfNeeded();
        await shoot(page, pictureOf(screen.id, set, width));
      });
    }
  }

  for (const dialog of RISK_DIALOGS) {
    test(`${dialog.id} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openAs(page, "lead", `/risks/${packRisk(dialog.caseId).id}`);
      await riskPage(page);
      await dialog.open(page);
      await expect(page.getByTestId(dialog.testId)).toBeVisible();
      await shoot(page, pictureOf(dialog.id, "light", width));
    });
  }
}

test("every screen and dialog has its pictures", () => {
  const wanted = SIZES.flatMap(([width]) => [
    ...RISK_SCREENS.map((screen) => pictureOf(screen.id, "light", width)),
    ...RISK_DIALOGS.map((dialog) => pictureOf(dialog.id, "light", width)),
    ...ALSO_DARK_AND_CONTRAST.flatMap((id) => [pictureOf(id, "dark", width), pictureOf(id, "contrast", width)]),
  ]);
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
