// T026 (TS-29; FR-039, NFR-PERF-02, NFR-PERF-03, NFR-PERF-10, NFR-PERF-11): on the started system in simulated mode,
// 200 loads of the proving list, 200 loads of a proving record page and 200 searches over the planned terms.
// Binding: the 95th percentile page load is at most 3 s (address entered to content shown) and the 95th percentile
// search at most 5 s (Search pressed to results shown). Reported, not binding: Largest Contentful Paint against 2.5 s,
// the longest input response against 200 ms, and the requests each page sends. Figures: test-results/framework-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { frameworkKey, pageIds, userWithMostRecords } from "../helpers/framework-key";
import { signInAsSeeded, waitForList, webMode } from "../e2e/framework-support";

const RUNS = 200;
const BUDGET = { p95PageLoadMs: 3000, p95SearchMs: 5000, lcpMs: 2500, inputMs: 200 };

test.skip(webMode() !== "simulated", "The proving pages exist in the simulated build only.");

/** The value at or below which 95% of the measurements fall (nearest rank). */
function p95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(0.95 * sorted.length) - 1];
}

function largestContentfulPaint(page: Page): Promise<number> {
  return page.evaluate(() => new Promise<number>((done) => {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      done(entries[entries.length - 1].startTime);
    }).observe({ type: "largest-contentful-paint", buffered: true });
  }));
}

/** The longest Event Timing entry for a click or key press so far (0: every response was under 16 ms). */
function longestInputResponse(page: Page): Promise<number> {
  return page.evaluate(() => new Promise<number>((done) => {
    const observer = new PerformanceObserver(() => {});
    observer.observe({ type: "event", buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
    requestAnimationFrame(() => setTimeout(() => {
      const entries = performance.getEntriesByType("event") as PerformanceEventTiming[];
      observer.disconnect();
      done(entries.filter((entry) => ["click", "keydown"].includes(entry.name)).reduce((longest, entry) => Math.max(longest, entry.duration), 0));
    }, 100));
  }));
}

interface Measured { loadsMs: number[]; p95Ms: number; lcpMs: number[]; maxLcpMs: number; requestsPerLoad: number[] }

/** Loads one address `RUNS` times, each a full load, and measures until `shown` resolves. */
async function measureLoads(page: Page, path: string, shown: (page: Page) => Promise<void>): Promise<Measured> {
  const loadsMs: number[] = [];
  const lcpMs: number[] = [];
  const requestsPerLoad: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    let requests = 0;
    const count = () => { requests += 1; };
    page.on("request", count);
    const started = Date.now();
    await page.goto(path);
    await shown(page);
    loadsMs.push(Date.now() - started);
    page.off("request", count);
    requestsPerLoad.push(requests);
    lcpMs.push(await largestContentfulPaint(page));
  }
  return { loadsMs, p95Ms: p95(loadsMs), lcpMs, maxLcpMs: Math.max(...lcpMs), requestsPerLoad };
}

// Each part's figures are kept here and written together after the last part, so one file holds the run.
const results: Record<string, unknown> = { budget: BUDGET, runs: RUNS, reportedNotBinding: ["lcpMs", "inputMs", "requestsPerLoad"] };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/framework-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

const reader = () => userWithMostRecords("issue");

/**
 * The identity mock limits token requests per minute, as the real identity service does (F-004), and each of a part's
 * 200 full page loads asks it again. A part run straight after another is told "The sign-in service is busy. Please
 * try again in 60 seconds." (Observed, T034). So every part after the first waits out that minute before it signs in.
 * The wait is outside every measurement.
 */
const IDENTITY_MOCK_WINDOW_MS = 61_000;
let aPartHasRun = false;
async function signInForPart(page: Page): Promise<void> {
  if (aPartHasRun) await page.waitForTimeout(IDENTITY_MOCK_WINDOW_MS);
  aPartHasRun = true;
  await signInAsSeeded(page, reader().user);
}

test("the proving list meets the page-load budget", async ({ page }) => {
  await signInForPart(page);
  const list = await measureLoads(page, "/framework/records/issue", (current) => waitForList(current));
  results.list = list;
  expect(list.p95Ms, "list: p95 page load").toBeLessThanOrEqual(BUDGET.p95PageLoadMs);
});

test("the proving record page meets the page-load budget", async ({ page }) => {
  await signInForPart(page);
  const record = await measureLoads(page, `/framework/records/issue/${pageIds(reader(), 1)[0]}`, async (current) => {
    await expect(current.getByTestId("record-header")).toBeVisible();
  });
  results.record = record;
  expect(record.p95Ms, "record page: p95 page load").toBeLessThanOrEqual(BUDGET.p95PageLoadMs);
});

test("searches over the planned terms meet the search budget", async ({ page }) => {
  await signInForPart(page);
  // The planned terms in turn, each typed into the list's box on one loaded page.
  const terms = frameworkKey().searchTerms.filter((term) => term.table === "issue").map((term) => term.term);
  await page.goto("/framework/records/issue");
  await waitForList(page);
  const searchesMs: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await page.getByRole("searchbox").fill(terms[run % terms.length]);
    const started = Date.now();
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByTestId("search-words")).toBeVisible();
    await waitForList(page);
    searchesMs.push(Date.now() - started);
    await page.getByRole("button", { name: "Clear search" }).click();
    await waitForList(page);
  }
  results.search = { searchesMs, p95Ms: p95(searchesMs) };
  results.inputMs = await longestInputResponse(page);
  expect(p95(searchesMs), "search: p95").toBeLessThanOrEqual(BUDGET.p95SearchMs);
});
