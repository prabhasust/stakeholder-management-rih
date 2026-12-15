// F-033 T100 (TS-41; NFR-004, NFR-PERF-10): quick speed checks of the Migration review and session pages on the started system,
// simulated mode, Local pack. `npm run test:perf:migration`. **Under waiver WVR-PERF-01**: a few loads only; the 95th percentile over
// many loads (the plan's page budget: 3 seconds for 95% of runs) is the end-to-end pass's. Nothing here claims the 95th percentile.
// The store-call budgets (at most 3 per row plus 3 per check step; 4 per row plus 2 per load step) and the CON-06 and CON-07 request
// counts are counted by tests/system/migration-call-counts.test.ts, which the same npm script runs next.
// Headroom against a real request limit belongs to F-036 and is recorded there, never marked passed here.
// Figures: test-results/migration-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { moveTo, webMode } from "../e2e/framework-support";
import { openAsSteward, stageAndOpen } from "../e2e/migration-support";

const RUNS = 3;
const BUDGET = { pageLoadMs: 3000 };

test.skip(webMode() !== "simulated", "The migration pages are measured in the simulated build only.");

const results: Record<string, unknown> = { waiver: "WVR-PERF-01", budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/migration-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** Moves to an address `RUNS` times, from Home each time, and times each until `shown` is visible. */
async function loads(page: Page, path: string, shown: string): Promise<number[]> {
  const times: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await moveTo(page, "/");
    const started = Date.now();
    await moveTo(page, path);
    await expect(page.getByTestId(shown).first()).toBeVisible();
    times.push(Date.now() - started);
  }
  return times;
}

test("nfr_004 the batch list and a batch page show within 3 s", async ({ page }) => {
  await openAsSteward(page, "/migration");
  await expect(page.getByTestId("batch-list")).toBeVisible();
  await stageAndOpen(page, "aria-organisations.csv", "aria-organisations");
  // The dialog opened the batch, so the address bar holds its path.
  const batchPath = new URL(page.url()).pathname;
  expect(batchPath).toMatch(/^\/migration\/[0-9a-f-]{36}$/);
  const list = await loads(page, "/migration", "batch-row");
  const batch = await loads(page, batchPath, "batch-page");
  Object.assign(results, { listMs: list, batchMs: batch });
  for (const times of [list, batch]) expect(Math.max(...times)).toBeLessThanOrEqual(BUDGET.pageLoadMs);
});

test("nfr_004 the measure can fail: a reply held back longer than the budget is over it", async ({ page }) => {
  await openAsSteward(page, "/");
  await page.route("**/api/v1/migration/batches*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET.pageLoadMs + 500));
    await route.continue();
  });
  // The page frame shows at once, so the time is taken until the first batch row shows, which waits on the held reply.
  const [time] = await loads(page, "/migration", "batch-row");
  expect(time).toBeGreaterThan(BUDGET.pageLoadMs);
});
