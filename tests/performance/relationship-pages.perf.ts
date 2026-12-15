// F-025 T090 (TS-33; NFR-001, NFR-PERF-02, SC-007): a quick speed check of Home with its needs-attention row, the priority list, the map,
// the heat map, the needs-attention list and one person page, on the started system, simulated mode, Local pack.
// `npm run test:perf:relationships`. A few loads only: the 95% measure over many loads belongs to the end-to-end performance pass and
// is recorded as deferred, not passed (WVR-PERF-01). Store calls per door are counted by tests/system/relationship-budgets.test.ts.
// Figures: test-results/relationship-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { moveTo, webMode } from "../e2e/framework-support";
import { holders, openAs, pageOfCase } from "../e2e/relationship-support";

const RUNS = 3;
const BUDGET = { pageLoadMs: 3000 };

test.skip(webMode() !== "simulated", "The relationship screens are measured in the simulated build only.");

const results: Record<string, unknown> = { budget: BUDGET, runs: RUNS, ninetyFivePercentMeasure: "deferred (WVR-PERF-01)" };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/relationship-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** Moves to an address `RUNS` times, from another page each time, and times each until `shown` is visible. */
async function loads(page: Page, path: string, shown: string): Promise<number[]> {
  const times: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await moveTo(page, "/stakeholders");
    const started = Date.now();
    await moveTo(page, path);
    await expect(page.getByTestId(shown).first()).toBeVisible({ timeout: 30_000 });
    times.push(Date.now() - started);
  }
  return times;
}

const slowest = (times: number[]) => Math.max(...times);

test("nfr_001 Home with its row, the list, the map, the heat map, needs attention and a person page show within 3 s", async ({ page }) => {
  await openAs(page, holders()[0], "/priority-map");
  const list = await loads(page, "/priority-map", "priority-list");
  const map = await loads(page, "/priority-map?view=map", "priority-map-view");
  const heat = await loads(page, "/priority-map/heat-map", "heat-map");
  const attention = await loads(page, "/priority-map/needs-attention", "needs-attention");
  const person = await loads(page, pageOfCase("ASM-COOLING"), "latest-assessment");
  const home: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await moveTo(page, "/stakeholders");
    const started = Date.now();
    await moveTo(page, "/");
    await expect(page.locator("section.theme-card").filter({ has: page.getByRole("heading", { name: "Needs your attention" }) }).locator(".home-entry, [data-testid='empty-note']").first()).toBeVisible({ timeout: 30_000 });
    home.push(Date.now() - started);
  }
  Object.assign(results, { homeMs: home, listMs: list, mapMs: map, heatMapMs: heat, needsAttentionMs: attention, personPageMs: person });
  // Quick loads are recorded, not a gate (F-025 pr feedback 1, item 1; WVR-PERF-01): a page over the budget is named in the figures
  // file and in the test's annotations, and the end-to-end speed pass before F-036 decides. The check below this test proves the
  // measure can still show a slow page. The store-call budgets (relationship-budgets.test.ts) are the gate.
  const named = { home, list, map, heatMap: heat, needsAttention: attention, personPage: person };
  const over = Object.entries(named).filter(([, times]) => slowest(times) > BUDGET.pageLoadMs).map(([name]) => name);
  Object.assign(results, { overBudgetPages: over });
  for (const name of over) test.info().annotations.push({ type: "over-budget", description: `${name}: slowest ${slowest(named[name as keyof typeof named])} ms of ${BUDGET.pageLoadMs} ms` });
});

test("nfr_001 the measure can fail: a store reply held back longer than the budget is over it", async ({ page }) => {
  await openAs(page, holders()[0], "/stakeholders");
  await page.route(/\/api\/v1\/relationships\/priority(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET.pageLoadMs + 500));
    await route.continue();
  });
  const [time] = await loads(page, "/priority-map", "priority-list");
  expect(time).toBeGreaterThan(BUDGET.pageLoadMs);
});
