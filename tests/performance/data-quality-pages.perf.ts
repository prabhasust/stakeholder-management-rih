// F-031 T115 (TS-43; NFR-002, NFR-PERF-02): quick speed checks of the Data quality summary, one list page and the weekly digest on the started system,
// simulated mode, Local pack. `npm run test:perf:data-quality`. **Under waiver WVR-PERF-01**: 20 loads of each, one after another; the 95th percentile
// of 20 is the second slowest. The long runs at year-3 scale are the end-to-end pass's, and nothing here claims them. The store calls of each door are
// counted in tests/system/data-quality-budgets.test.ts. Figures: test-results/data-quality-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { keyUser } from "../support/data-quality-key";
import { moveTo, signInAsSeeded, webMode } from "../e2e/framework-support";

const RUNS = 20;
const BUDGET = { pageLoadMs: 3000 };

test.skip(webMode() !== "simulated", "The data quality screens are measured in the simulated build only.");

const results: Record<string, unknown> = { waiver: "WVR-PERF-01", budget: BUDGET, runs: RUNS };
// Written as soon as the figures are in, so a failing run still leaves them (a failed test restarts the worker, and an afterAll would see none).
function writeFigures(): void {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/data-quality-performance.json", `${JSON.stringify(results, null, 2)}\n`);
}

/** Moves to an address `RUNS` times, from Home each time, and times each until `shown` is visible. */
async function loads(page: Page, path: string, shown: (page: Page) => ReturnType<Page["getByTestId"]>, runs = RUNS, before?: (page: Page) => Promise<void>): Promise<number[]> {
  const times: number[] = [];
  for (let run = 0; run < runs; run += 1) {
    await moveTo(page, "/");
    const started = Date.now();
    await moveTo(page, path);
    await before?.(page);
    await expect(shown(page).first()).toBeVisible({ timeout: 30_000 });
    times.push(Date.now() - started);
  }
  return times;
}

/** The 95th percentile of the times: the value that 95 in 100 are at or below (the second slowest of 20). */
const p95 = (times: number[]): number => [...times].sort((one, other) => one - other)[Math.ceil(times.length * 0.95) - 1];

test("nfr_001 the summary, a list page and the digest show within 3 s at the 95th percentile of 20 loads", async ({ page }) => {
  await signInAsSeeded(page, keyUser("networkSteward"));
  // What the door answered and when (status and the time between the request and its reply), to tell a slow door from a slow page.
  const door: Array<{ status: number; ms: number }> = [];
  page.on("requestfinished", async (request) => {
    if (!/\/api\/v1\/data-quality(\?|$)/.test(request.url())) return;
    const reply = await request.response();
    const timing = request.timing();
    door.push({ status: reply?.status() ?? 0, ms: Math.round(timing.responseEnd - timing.requestStart) });
  });
  const summary = await loads(page, "/data-quality", (current) => current.getByTestId("dq-measure-completeness"));
  Object.assign(results, { summaryDoor: door.slice() });
  const list = await loads(page, "/data-quality", (current) => current.getByTestId(/^dq-row-/), RUNS, async (current) => {
    await current.getByTestId("dq-tab-stale").click();
  });
  const digest = await loads(page, "/digest", (current) => current.locator("div[data-testid=digest-page]"));
  Object.assign(results, { summaryMs: summary, listMs: list, digestMs: digest, p95: { summary: p95(summary), list: p95(list), digest: p95(digest) } });
  writeFigures();
  for (const times of [summary, list, digest]) expect(p95(times)).toBeLessThanOrEqual(BUDGET.pageLoadMs);
});

test("nfr_001 the measure can fail: a digest reply held back longer than the budget is over it", async ({ page }) => {
  await signInAsSeeded(page, keyUser("networkSteward"));
  await page.route(/\/api\/v1\/digest(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET.pageLoadMs + 500));
    await route.continue();
  });
  const times = await loads(page, "/digest", (current) => current.locator("div[data-testid=digest-page]"), 3);
  expect(p95(times)).toBeGreaterThan(BUDGET.pageLoadMs);
});
