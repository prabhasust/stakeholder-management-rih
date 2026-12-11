// F-027 T063 (T-PERF-01; FR-028, NFR-001, NFR-PERF-04): a quick speed check of the dashboard views on the started system,
// simulated mode, Local pack. `npm run test:perf:dashboards`. Three loads of each view only: the real measure belongs to
// the end-to-end performance pass (WVR-PERF-01). Figures: test-results/dashboards-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import { areaCard, viewsOf, type ViewName } from "../e2e/dashboards-support";
import { moveTo, signInAsSeeded, webMode } from "../e2e/framework-support";

const RUNS = 3;
const BUDGET_MS = 10_000;

test.skip(webMode() !== "simulated", "The dashboards are measured in the simulated build only.");

const results: Record<string, unknown> = { budgetMs: BUDGET_MS, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/dashboards-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** Milliseconds from opening the view until its figures are on the screen; over the budget when they never come. */
async function timeToShow(page: Page, view: ViewName): Promise<number> {
  await moveTo(page, "/");
  const started = Date.now();
  await moveTo(page, `/dashboards/${view}`);
  await areaCard(page, "Key relationships").waitFor({ timeout: BUDGET_MS }).catch(() => undefined);
  return Date.now() - started;
}

const VIEWERS: ViewerKey[] = ["V4-EXEC-RES", "V1-NET-ENG-GEN"];

for (const viewer of VIEWERS) {
  test(`nfr_001 ${viewer} sees each of their views within 10 s`, async ({ page }) => {
    await signInAsSeeded(page, FIXED_VIEWERS[viewer]);
    for (const view of viewsOf(viewer)) {
      const times: number[] = [];
      for (let run = 0; run < RUNS; run += 1) times.push(await timeToShow(page, view));
      results[`${viewer} ${view}`] = times;
      expect(Math.max(...times), `${view}: ${times.join(", ")} ms`).toBeLessThanOrEqual(BUDGET_MS);
    }
  });
}

/** Sets the reports mock's fault mode through mock control, with the reports run's own credential. */
async function setReportsFault(request: APIRequestContext, mode: "none" | "slow"): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_REPORTS_RUN_ID}/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_REPORTS_CREDENTIAL}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}

test("nfr_001 the measure can fail: with the reporting service slow, the view is not there in 10 s", async ({ page, request }) => {
  await signInAsSeeded(page, FIXED_VIEWERS["V4-EXEC-RES"]);
  await setReportsFault(request, "slow");
  try {
    const time = await timeToShow(page, "executive");
    results["executive with a slow reporting service"] = time;
    expect(time).toBeGreaterThanOrEqual(BUDGET_MS);
    await expect(areaCard(page, "Key relationships")).toHaveCount(0);
  } finally {
    await setReportsFault(request, "none");
  }
});
