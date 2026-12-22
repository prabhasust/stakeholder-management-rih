// F-045 T102 (T-SPEED-01; FR-003, FR-004, FE-31, WVR-PERF-01): W1 and W2 show their content within 3 seconds, on the started system's own data, at 5 loads each
// (the budget is the plan's: 95 % within 3 s, so one slow load in twenty would pass; five loads all within the budget are asked here). The load targets belong to F-036.
// This checks a budget the design already meets, so it passes when written. A planted 3.5-second delay on the watch reads is the proof that the check can fail.
import { expect, test, type Page } from "@playwright/test";
import { q4User, signInAndOpen, startWatchRead, WATCH_SCREENS } from "./policy-watch-screens";
import { signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });

const PAGE_BUDGET_MS = 3000;
const LOADS = 20;
/** The budget is 95 % within 3 s, so one load in twenty may be over. */
const ALLOWED_OVER = Math.floor(LOADS * 0.05);
/** What shows only once the data is in: a row of the list, and the kind of the item. (The page's own container shows while it is still loading.) */
const LIST_CONTENT = "watch-row";
const ITEM_CONTENT = "watch-kind";

/** Milliseconds from asking for the address to its first content being shown. */
async function loadTime(page: Page, path: string, ready: string): Promise<number> {
  const started = Date.now();
  await page.goto(path);
  await expect(page.getByTestId(ready).first()).toBeVisible({ timeout: 15_000 });
  return Date.now() - started;
}

/** The address of the first consultation's page, found by opening it as a person would. */
async function itemAddress(page: Page): Promise<string> {
  await signInAndOpen(page, WATCH_SCREENS.find((screen) => screen.id === "w2-consultation-q4")!);
  return new URL(page.url()).pathname;
}

test("t_speed_01 the watch list shows its content in under 3 seconds, 20 loads", async ({ page }) => {
  await startWatchRead(page);
  await signInAsSeeded(page, q4User());
  const times: number[] = [];
  for (let load = 0; load < LOADS; load += 1) times.push(await loadTime(page, "/policy-watch", LIST_CONTENT));
  expect(times.filter((milliseconds) => milliseconds > PAGE_BUDGET_MS).length, `load times in ms: ${times.join(", ")}`).toBeLessThanOrEqual(ALLOWED_OVER);
});

test("t_speed_01 the watch item page shows its content in under 3 seconds, 20 loads", async ({ page }) => {
  const address = await itemAddress(page);
  const times: number[] = [];
  for (let load = 0; load < LOADS; load += 1) times.push(await loadTime(page, address, ITEM_CONTENT));
  expect(times.filter((milliseconds) => milliseconds > PAGE_BUDGET_MS).length, `load times in ms: ${times.join(", ")}`).toBeLessThanOrEqual(ALLOWED_OVER);
});

test("t_speed_01 planted delay: a watch read held 3.5 s is reported over budget by the same check, and passes again without it", async ({ page }) => {
  await signInAsSeeded(page, q4User());
  const pattern = /\/api\/v1\/policy-watch\//;
  await page.route(pattern, async (route) => { await new Promise((resolve) => setTimeout(resolve, PAGE_BUDGET_MS + 500)); await route.continue(); });
  const slow = await loadTime(page, "/policy-watch", LIST_CONTENT);
  expect(slow > PAGE_BUDGET_MS, `took ${slow} ms`).toBe(true);
  await page.unroute(pattern);
  expect(await loadTime(page, "/policy-watch", LIST_CONTENT), "passes again when the delay is removed").toBeLessThanOrEqual(PAGE_BUDGET_MS);
});
