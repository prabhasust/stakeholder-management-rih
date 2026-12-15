// F-021 T082 (TS-35, P21; FR-030): the review pictures, taken from the started system in simulated mode. Every commitment screen in
// the light set at 1440 × 900, 1024 × 768 and 390 × 844; the list, board and page also in dark and contrast at the same sizes; every
// dialog at 1440 and 390; and the named states of contracts/commitment-screens-ui.md UI-07 that the pack can show. Run with
// COMMITMENT_SHOTS=take; without it every test here is skipped, so a normal run writes nothing. Synthetic data only.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { waitUntilLoaded } from "./design-screens";
import { resetRecords } from "./framework-support";
import { COMMITMENT_DIALOGS, COMMITMENT_SCREENS } from "./commitment-screen-list";
import { laidCommitment, openAs } from "./commitment-support";

const folder = "specs/021-commitments-and-obligations/evidence/screens";
const ALSO_DARK_AND_CONTRAST = ["S-1 list", "S-2 board", "S-3 page"];
const SIZES = [[1440, 900], [1024, 768], [390, 844]] as const;
const DIALOG_SIZES = [[1440, 900], [390, 844]] as const;

test.skip(process.env.COMMITMENT_SHOTS !== "take", "Set COMMITMENT_SHOTS=take to take the review pictures.");
test.describe.configure({ mode: "serial" });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const nameOf = (id: string) => id.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
const pictureOf = (id: string, set: string, width: number) => `${folder}/${nameOf(id)}-${set}-${width}.png`;

async function shoot(page: Page, path: string): Promise<void> {
  await waitUntilLoaded(page);
  await page.waitForTimeout(800);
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

for (const [width, height] of SIZES) {
  for (const screen of COMMITMENT_SCREENS) {
    const sets = ALSO_DARK_AND_CONTRAST.includes(screen.id) ? ["light", "dark", "contrast"] as const : ["light"] as const;
    for (const set of sets) {
      test(`${screen.id} in ${set} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await openAs(page, "lead", screen.path());
        await expect(screen.ready(page)).toBeVisible();
        if (set !== "light") await wearValueSet(page, set);
        await shoot(page, pictureOf(screen.id, set, width));
      });
    }
  }
}

for (const [width, height] of DIALOG_SIZES) {
  for (const dialog of COMMITMENT_DIALOGS) {
    test(`${dialog.id} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openAs(page, "lead", `/my-commitments/${laidCommitment("COM-DUE-P8").id}`);
      await expect(page.getByTestId("commitment-page")).toBeVisible();
      await dialog.open(page);
      await expect(page.getByTestId(dialog.testId)).toBeVisible();
      await shoot(page, pictureOf(dialog.id, "light", width));
    });
  }
}

/** The named states of UI-07 the pack can show: a screen, who sees it, and what to do before the picture. */
const STATES: ReadonlyArray<{ id: string; profile: string; path: () => string; ready: (page: Page) => ReturnType<Page["locator"]>; before?: (page: Page) => Promise<void> }> = [
  { id: "S-1 list no match", profile: "lead", path: () => "/my-commitments", ready: (page) => page.getByTestId("commitments-page"),
    before: async (page) => { await page.getByLabel(/^Search/).fill("zzzz no such commitment"); await page.keyboard.press("Enter"); } },
  { id: "S-2 board move menu", profile: "lead", path: () => "/my-commitments?view=board", ready: (page) => page.getByTestId("board-card").first(),
    before: async (page) => { await page.getByRole("button", { name: /Move to…/ }).first().click(); } },
  { id: "S-3 page overdue", profile: "lead", path: () => `/my-commitments/${laidCommitment("COM-OVD-1").id}`, ready: (page) => page.getByTestId("commitment-page") },
  { id: "S-3 page done", profile: "lead", path: () => `/my-commitments/${laidCommitment("COM-DONE-PAST").id}`, ready: (page) => page.getByTestId("commitment-page") },
  { id: "S-3 page removed", profile: "lead", path: () => `/my-commitments/${laidCommitment("COM-SOFTDEL").id}`, ready: (page) => page.getByTestId("commitment-page") },
  { id: "S-9 home empty", profile: "admin", path: () => "/", ready: (page) => page.getByRole("region", { name: "Due soon" }) },
];

for (const [width, height] of DIALOG_SIZES) {
  for (const state of STATES) {
    test(`${state.id} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openAs(page, state.profile, state.path());
      await expect(state.ready(page)).toBeVisible();
      await state.before?.(page);
      await shoot(page, pictureOf(state.id, "light", width));
    });
  }
}

test("every screen, dialog and state has its pictures", () => {
  const wanted = [
    ...SIZES.flatMap(([width]) => COMMITMENT_SCREENS.map((screen) => pictureOf(screen.id, "light", width))),
    ...SIZES.flatMap(([width]) => ALSO_DARK_AND_CONTRAST.flatMap((id) => [pictureOf(id, "dark", width), pictureOf(id, "contrast", width)])),
    ...DIALOG_SIZES.flatMap(([width]) => COMMITMENT_DIALOGS.map((dialog) => pictureOf(dialog.id, "light", width))),
    ...DIALOG_SIZES.flatMap(([width]) => STATES.map((state) => pictureOf(state.id, "light", width))),
  ];
  expect(wanted.length).toBeGreaterThan(50);
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
