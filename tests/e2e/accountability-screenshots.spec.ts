// F-026 T056 (TS-19, P21; FR-013, NFR-002, FS 9.7, SC-010; contracts/accountability-screens-ui.md UI-08): the review
// pictures, taken from the started system in simulated mode. The list and the board in their default state at 1440 × 900,
// 1024 × 768 and 390 × 844, each in light, dark and contrast (this holds the six pictures FR-013 names); the other named
// states of UI-08 in light at 1440 and 390; the board's table at 1440 in light. Run with ACCOUNTABILITY_SHOTS=take;
// without it every test here is skipped, so a normal run writes nothing. Synthetic data only.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { accountabilityKey } from "../support/accountability-doors";
import { waitUntilLoaded } from "./design-screens";
import { moveTo, resetRecords, setRecordsFault, signInAsSeeded } from "./framework-support";

const folder = "specs/026-accountability-view/evidence/screens";
const SIZES = [[1440, 900], [1024, 768], [390, 844]] as const;
const STATE_SIZES = [[1440, 900], [390, 844]] as const;
const SETS = ["light", "dark", "contrast"] as const;

test.skip(process.env.ACCOUNTABILITY_SHOTS !== "take", "Set ACCOUNTABILITY_SHOTS=take to take the review pictures.");
test.describe.configure({ mode: "serial" });
test.afterEach(async ({ request }) => { await setRecordsFault(request, "none"); await resetRecords(request); });

type Tester = "engagerGeneral" | "retailEngager";

/** One picture: which tester opens which address, and what must show before the picture is taken. */
interface Shot {
  id: string;
  tester: Tester;
  path: () => string;
  ready: (page: Page) => Locator;
}

const s1Filter = () => `stakeholder=${accountabilityKey().pack.stakeholders.S1.recordId}&stakeholderKind=person`;
const s3Filter = () => `stakeholder=${accountabilityKey().pack.stakeholders.S3.recordId}&stakeholderKind=person`;

// The default state of each screen, in every viewport and value set (UI-08 S-1 and S-2).
const SCREENS: Shot[] = [
  { id: "list-default", tester: "engagerGeneral", path: () => `/accountability?${s1Filter()}`, ready: (page) => page.getByTestId("owner-group").first() },
  { id: "board-default", tester: "engagerGeneral", path: () => "/accountability?view=board", ready: (page) => page.getByTestId("board-card").first() },
];

// The other named states of UI-08, in light. S3's only item is hidden from the engager, so the list has nothing to show;
// S1 is hidden from the Retail engager, so that filter is dropped (key refusal ACV-REF-HIDDEN-STAKEHOLDER).
const STATES: Shot[] = [
  { id: "list-nothing-matches", tester: "engagerGeneral", path: () => `/accountability?${s3Filter()}`, ready: (page) => page.getByTestId("accountability-empty") },
  { id: "list-filter-dropped", tester: "retailEngager", path: () => `/accountability?${s1Filter()}`, ready: (page) => page.getByText("One filter could not be applied, so it was left out.") },
  { id: "board-open-and-closed", tester: "engagerGeneral", path: () => "/accountability?view=board&status=all", ready: (page) => page.getByTestId("board-card").first() },
  { id: "board-show-all", tester: "engagerGeneral", path: () => "/accountability?view=board", ready: (page) => page.getByRole("button", { name: /^Show all \d+ in the table$/ }).first() },
];

const pictureOf = (id: string, set: string, width: number) => `${folder}/${id}-${set}-${width}.png`;

async function open(page: Page, shot: Shot): Promise<void> {
  await signInAsSeeded(page, accountabilityKey().pack.testers[shot.tester]);
  await moveTo(page, shot.path());
  await expect(shot.ready(page)).toBeVisible();
}

async function shoot(page: Page, path: string): Promise<void> {
  await waitUntilLoaded(page);
  await page.waitForTimeout(800);
  await page.mouse.move(0, 0);
  // A phone shows little above the fold, so its pictures take the whole page.
  await page.screenshot({ path, animations: "disabled", fullPage: page.viewportSize()!.width < 768 });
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
  for (const screen of SCREENS) {
    for (const set of SETS) {
      test(`${screen.id} in ${set} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await open(page, screen);
        if (set !== "light") await wearValueSet(page, set);
        await shoot(page, pictureOf(screen.id, set, width));
      });
    }
  }
}

for (const [width, height] of STATE_SIZES) {
  for (const state of STATES) {
    test(`${state.id} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, state);
      // The "Show all" button sits at the foot of a long column, so the picture scrolls to it.
      if (state.id === "board-show-all") await state.ready(page).scrollIntoViewIfNeeded();
      await shoot(page, pictureOf(state.id, "light", width));
    });
  }
}

// UI-08 S-3: the board's table holds one column.
test("board-table-open at 1440", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, { id: "board-table-open", tester: "engagerGeneral", path: () => "/accountability?view=table&column=open", ready: (one) => one.getByTestId("board-table") });
  await shoot(page, pictureOf("board-table-open", "light", 1440));
});

// Last: after the store has been busy, the backend takes a moment to trust it again, which a following test would meet.
for (const [width, height] of STATE_SIZES) {
  test(`list-store-busy at ${width}`, async ({ page, request }) => {
    await page.setViewportSize({ width, height });
    await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
    await setRecordsFault(request, "throttled");
    await moveTo(page, "/accountability");
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await shoot(page, pictureOf("list-store-busy", "light", width));
  });
}

test("every screen and state has its pictures", () => {
  const wanted = [
    ...SIZES.flatMap(([width]) => SCREENS.flatMap((screen) => SETS.map((set) => pictureOf(screen.id, set, width)))),
    ...STATE_SIZES.flatMap(([width]) => [...STATES.map((state) => pictureOf(state.id, "light", width)), pictureOf("list-store-busy", "light", width)]),
    pictureOf("board-table-open", "light", 1440),
  ];
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
