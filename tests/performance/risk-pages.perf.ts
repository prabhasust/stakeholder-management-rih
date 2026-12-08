// F-023 T052 (TS-29; NFR-001, NFR-PERF-02, NFR-PERF-03): a quick speed check of the risk screens on the started system,
// simulated mode, Local pack. `npm run test:perf:risks`. A few loads and searches only: the 95% measure over many loads
// belongs to the end-to-end performance pass (WVR-PERF-01). Store calls per door are counted by
// tests/system/risk-store-calls.test.ts. Figures: test-results/risk-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { moveTo, webMode } from "../e2e/framework-support";
import { openAs, packRisk } from "../e2e/risk-support";

const RUNS = 3;
const BUDGET = { pageLoadMs: 3000, searchMs: 5000 };

test.skip(webMode() !== "simulated", "The risk screens are measured in the simulated build only.");

const results: Record<string, unknown> = { budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/risk-performance.json", `${JSON.stringify(results, null, 2)}\n`);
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

const slowest = (times: number[]) => Math.max(...times);

test("nfr_001 the table, the matrix and a risk page show within 3 s, and a search within 5 s", async ({ page }) => {
  await openAs(page, "lead", "/risks");
  const table = await loads(page, "/risks", "risk-table");
  const matrix = await loads(page, "/risks?view=matrix", "risk-matrix-view");
  const record = await loads(page, `/risks/${packRisk("RSK-READY").id}`, "risk-page");

  const searches: number[] = [];
  await moveTo(page, "/risks?view=table");
  const box = page.getByRole("searchbox", { name: "Search risk titles" });
  for (const word of ["Synthetic", "risk", "delivery"]) {
    const reply = page.waitForResponse((response) => response.url().includes(`q=${word}`));
    const started = Date.now();
    await box.fill(word);
    await reply;
    searches.push(Date.now() - started);
  }

  Object.assign(results, { tableMs: table, matrixMs: matrix, riskPageMs: record, searchMs: searches });
  for (const times of [table, matrix, record]) expect(slowest(times)).toBeLessThanOrEqual(BUDGET.pageLoadMs);
  expect(slowest(searches)).toBeLessThanOrEqual(BUDGET.searchMs);
});

test("nfr_001 the measure can fail: a reply held back longer than the budget is over it", async ({ page }) => {
  await openAs(page, "lead", "/");
  await page.route(/\/api\/v1\/risks(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET.pageLoadMs + 500));
    await route.continue();
  });
  const [time] = await loads(page, "/risks?view=table", "risk-table");
  expect(time).toBeGreaterThan(BUDGET.pageLoadMs);
});
