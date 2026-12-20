// F-026 T057 (TS-20; NFR-001, NFR-PERF-01, NFR-PERF-02, NFR-PERF-03, SC-007): quick speed checks of the accountability view
// on the started system, simulated mode, Local pack. `npm run test:perf:accountability`. **Under waiver WVR-PERF-01**: a
// few loads only. The list and the board must show within 3 s, and three filtered views (stakeholder S1, the organisation
// of S1, role Regulator) within 5 s. The 95th percentile over many loads is the end-to-end pass's and is reported
// `not run` here; nothing in this file claims it. The store-call budgets of each door are T022's
// (tests/system/accountability-store-calls.test.ts). Figures: test-results/accountability-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { accountabilityKey, queryOf, viewById } from "../support/accountability-doors";
import { moveTo, signInAsSeeded, webMode } from "../e2e/framework-support";

const RUNS = 3;
const BUDGET = { pageLoadMs: 3000, filteredViewMs: 5000 };
/** The held-back reply of the check that the measure can fail: 4 s, longer than the 3 s budget. */
const PLANTED_DELAY_MS = 4000;

test.skip(webMode() !== "simulated", "The accountability view is measured in the simulated build only.");

const results: Record<string, unknown> = { waiver: "WVR-PERF-01", percentile95: "not run", budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/accountability-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** The view's address for one of the key's views, with the key's names turned into ids. */
function addressOfView(viewId: string): string {
  return `/accountability?${new URLSearchParams(queryOf(viewById(viewId))).toString()}`;
}

/** Moves to an address `runs` times, from Home each time, and times each until `shown` is visible. */
async function loads(page: Page, path: string, shown: string, runs = RUNS): Promise<number[]> {
  const times: number[] = [];
  for (let run = 0; run < runs; run += 1) {
    await moveTo(page, "/");
    const started = Date.now();
    await moveTo(page, path);
    await expect(page.getByTestId(shown).first()).toBeVisible({ timeout: 30_000 });
    times.push(Date.now() - started);
  }
  return times;
}

const slowest = (times: number[]) => Math.max(...times);

async function signIn(page: Page): Promise<void> {
  await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
}

// First: the measure is shown to fail when a reply is held back past the budget.
test("nfr_001 the measure can fail: a reply held back 4 s is over the 3 s budget", async ({ page }) => {
  await signIn(page);
  await page.route(/\/api\/v1\/accountability(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, PLANTED_DELAY_MS));
    await route.continue();
  });
  const [time] = await loads(page, "/accountability", "owner-group", 1);
  Object.assign(results, { plantedDelayMs: PLANTED_DELAY_MS, heldBackListMs: time });
  expect(time).toBeGreaterThan(BUDGET.pageLoadMs);
});

test("nfr_001 the list and the board show within 3 s, and three filtered views within 5 s", async ({ page }) => {
  await signIn(page);
  const list = await loads(page, "/accountability", "owner-group");
  const board = await loads(page, "/accountability?view=board", "board-card");
  const filtered = {
    stakeholderS1: await loads(page, addressOfView("ACV-VIEW-ENGAGERGENERAL-STAKEHOLDER-S1"), "owner-group"),
    organisationOfS1: await loads(page, addressOfView("ACV-VIEW-ENGAGERGENERAL-ORG-S1"), "owner-group"),
    roleRegulator: await loads(page, addressOfView("ACV-VIEW-ENGAGERGENERAL-ROLE-REGULATOR"), "owner-group"),
  };

  Object.assign(results, { listMs: list, boardMs: board, filteredMs: filtered });
  for (const times of [list, board]) expect(slowest(times)).toBeLessThanOrEqual(BUDGET.pageLoadMs);
  for (const times of Object.values(filtered)) expect(slowest(times)).toBeLessThanOrEqual(BUDGET.filteredViewMs);
});
