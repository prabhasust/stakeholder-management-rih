// F-020 T070 (TS T-PERF-01; NFR-003, NFR-PERF-02): a quick speed check of the capture review with AI suggestions, on the started
// system, simulated mode, Local pack. `npm run test:perf:ai-capture`. The review of the showcase email is opened 20 times with the
// assistant mock slow (10 s a call), so the page is measured while the proposal is still being asked for: it must be usable within
// 3 s at the 95th percentile and never wait for it. A second case plants a delay on the review door to show that the measure can fail.
// This is the quick check the waiver WVR-PERF-01 allows. The full speed pass is F-036's. Figures: test-results/ai-capture-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { signInAsCaptureUser } from "../e2e/capture-support";
import { everyFieldSuggest, itemOwnedBy, SHOWCASE_CASE, showcaseUser } from "../e2e/ai-capture-support";
import { moveTo, resetRecords, webMode } from "../e2e/framework-support";

const RUNS = 20;
const BUDGET_MS = 3000;

test.skip(webMode() !== "simulated", "The AI capture review is measured in the simulated build only.");

const results: Record<string, unknown> = { budgetMs: BUDGET_MS, runs: RUNS, assistantFault: "slow", waiver: "WVR-PERF-01 (quick check only)" };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/ai-capture-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

async function setAssistantFault(request: APIRequestContext, mode: "slow" | "none"): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_ASSISTANT_RUN_ID}/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_ASSISTANT_CREDENTIAL}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}

test.beforeEach(async ({ request }) => {
  await resetRecords(request);
  await everyFieldSuggest(request);
  await setAssistantFault(request, "slow");
});
test.afterEach(async ({ request }) => { await setAssistantFault(request, "none"); });

/** Opens the review from Home and returns how long it took until the person can confirm (the page is usable). */
async function reviewOpening(page: Page, itemId: string): Promise<number> {
  await moveTo(page, "/");
  const started = Date.now();
  await moveTo(page, `/capture-inbox/${itemId}`);
  await expect(page.getByRole("button", { name: "Confirm and save" })).toBeVisible();
  return Date.now() - started;
}

/** The time that 95 of every 100 openings are at or under. */
function percentile95(times: number[]): number {
  const sorted = [...times].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1];
}

test("nfr_003 the review is usable within 3 s at the 95th percentile of 20 openings with the assistant slow", async ({ page }) => {
  const user = showcaseUser();
  await signInAsCaptureUser(page, user);
  const itemId = itemOwnedBy(SHOWCASE_CASE, user);
  const times: number[] = [];
  for (let run = 0; run < RUNS; run += 1) times.push(await reviewOpening(page, itemId));

  Object.assign(results, { reviewMs: times, reviewP95Ms: percentile95(times) });
  expect(percentile95(times)).toBeLessThan(BUDGET_MS);
});

test("nfr_003 the measure can fail: a review door held back longer than the budget is over it", async ({ page }) => {
  const user = showcaseUser();
  await signInAsCaptureUser(page, user);
  const itemId = itemOwnedBy(SHOWCASE_CASE, user);
  await page.route(/\/api\/v1\/capture\/items\/[^/]+\/review$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET_MS + 500));
    await route.continue();
  });
  const plantedMs = await reviewOpening(page, itemId);
  Object.assign(results, { plantedDelayMs: plantedMs });
  expect(plantedMs).toBeGreaterThan(BUDGET_MS);
});
