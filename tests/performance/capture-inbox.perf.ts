// F-018 T075 (TS-45; NFR-003, NFR-PERF-02): a quick speed check of the capture inbox on the started system, simulated
// mode, Local pack. `npm run test:perf:capture`. The inbox of CAP-C35's S&E lead (five items) is loaded 20 times, then
// the mail mock is made slow (10 s a call) and a review must still be usable. The long measure belongs to the
// end-to-end performance pass (WVR-PERF-01). Figures: test-results/capture-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { saveEmail, signInAsCaptureUser, userOf } from "../e2e/capture-support";
import { moveTo, webMode } from "../e2e/framework-support";

const RUNS = 20;
const BUDGET_MS = 3000;

test.skip(webMode() !== "simulated", "The capture screens are measured in the simulated build only.");

const results: Record<string, unknown> = { budgetMs: BUDGET_MS, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/capture-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** Opens the inbox from Home and returns how long the list took to show. */
async function inboxLoad(page: Page): Promise<number> {
  await moveTo(page, "/");
  const started = Date.now();
  await moveTo(page, "/capture-inbox");
  await expect(page.getByRole("listbox", { name: "Items to confirm" })).toBeVisible();
  return Date.now() - started;
}

/** The time that 95 of every 100 loads are at or under. */
function percentile95(times: number[]): number {
  const sorted = [...times].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1];
}

async function setMailFault(request: APIRequestContext, mode: "slow" | "none"): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_MAIL_RUN_ID}/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_MAIL_CREDENTIAL}` },
    data: { mode },
  });
  expect(reply.ok()).toBe(true);
}

test("nfr_003 the inbox shows within 3 s at the 95th percentile of 20 loads", async ({ page }) => {
  await signInAsCaptureUser(page, userOf("CAP-C35-se-lead-inbox-at-T"));
  const times: number[] = [];
  for (let run = 0; run < RUNS; run += 1) times.push(await inboxLoad(page));

  Object.assign(results, { inboxMs: times, inboxP95Ms: percentile95(times) });
  expect(percentile95(times)).toBeLessThan(BUDGET_MS);
});

test("nfr_003 the measure can fail: a list held back longer than the budget is over it", async ({ page }) => {
  await signInAsCaptureUser(page, userOf("CAP-C35-se-lead-inbox-at-T"));
  await page.route(/\/api\/v1\/capture\/items(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET_MS + 500));
    await route.continue();
  });
  expect(await inboxLoad(page)).toBeGreaterThan(BUDGET_MS);
});

test("nfr_perf_02 with mail 10 s slow the review is usable at once and says the original cannot be opened", async ({ page, request }) => {
  const authorization = await signInAsCaptureUser(page, userOf("CAP-C01-letter-from-known-stakeholder"));
  const itemId = await saveEmail(page, authorization, "CAP-C01-letter-from-known-stakeholder");
  await setMailFault(request, "slow");
  try {
    const started = Date.now();
    await moveTo(page, `/capture-inbox/${itemId}`);
    await expect(page.getByRole("button", { name: "Confirm and save" })).toBeVisible();
    const usableMs = Date.now() - started;
    const title = page.getByRole("textbox", { name: "Title (Required)" });
    await title.fill("Typed while the original was still opening");

    const original = page.getByRole("region", { name: "Original email" });
    await expect(original).toContainText("The original can't be opened right now.", { timeout: 60_000 });
    Object.assign(results, { slowMailReviewUsableMs: usableMs, slowMailOriginalGivenUpMs: Date.now() - started });
    expect(usableMs).toBeLessThan(BUDGET_MS);
    await expect(title).toHaveValue("Typed while the original was still opening");
  } finally {
    await setMailFault(request, "none");
  }
});
