// T054 (F-010 FR-024, NFR-PERF-02, NFR-PERF-11, SC-007): on the production build, in simulated mode, each shell page kind
// is loaded 20 times. The 95th percentile load (address entered to page title shown) must be at most 3000 ms, the
// Largest Contentful Paint at most 2500 ms, and the response to a key press and to a click on the user menu at most
// 200 ms. The figures go to test-results/shell-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectSignedInAs, hubUser, hubUserName, signInAs } from "../e2e/support";

const LOADS_PER_KIND = 20;
const BUDGET = { p95LoadMs: 3000, lcpMs: 2500, inputMs: 200 };
// F-014 built Stakeholders (CR-F014-03) and F-025 builds Priority map (CR-F025-05), so the not-ready-yet page is measured at Issues.
const PAGE_KINDS = { home: "/", "not-ready-yet": "/issues", refused: "/admin", "not-found": "/no-such-page" } as const;

/** The value at or below which 95% of the measurements fall (nearest rank). */
function p95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(0.95 * sorted.length) - 1];
}

/** The page's Largest Contentful Paint so far, in milliseconds from the start of the load. */
function largestContentfulPaint(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((done) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          done(entries[entries.length - 1].startTime);
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
}

/**
 * The longest time the page took to answer a click or key press, from the Event Timing entries. The browser reports only
 * events that took 16 ms or more, so 0 means every response was under 16 ms.
 */
function longestInputResponse(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((done) => {
        const observer = new PerformanceObserver(() => {});
        observer.observe({ type: "event", buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
        // Give the browser one frame to report, then read what it holds.
        requestAnimationFrame(() =>
          setTimeout(() => {
            const entries = performance.getEntriesByType("event") as PerformanceEventTiming[];
            const inputs = entries.filter((entry) => ["click", "pointerup", "keydown", "keyup"].includes(entry.name));
            observer.disconnect();
            done(inputs.reduce((longest, entry) => Math.max(longest, entry.duration), 0));
          }, 100),
        );
      }),
  );
}

test("the shell pages meet the load, paint and input budgets", async ({ page }) => {
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);

  const results: Record<string, { loadsMs: number[]; p95LoadMs: number; lcpMs: number[]; maxLcpMs: number }> = {};
  for (const [kind, path] of Object.entries(PAGE_KINDS)) {
    const loadsMs: number[] = [];
    const lcpMs: number[] = [];
    for (let load = 0; load < LOADS_PER_KIND; load++) {
      const started = Date.now();
      await page.goto(path);
      await expect(page.getByTestId("page-title")).toBeVisible();
      loadsMs.push(Date.now() - started);
      lcpMs.push(await largestContentfulPaint(page));
    }
    results[kind] = { loadsMs, p95LoadMs: p95(loadsMs), lcpMs, maxLcpMs: Math.max(...lcpMs) };
  }

  // Input: a click on the user menu, then a key press (Escape closes it).
  await page.goto("/");
  await expect(page.getByTestId("page-title")).toBeVisible();
  await page.getByTestId("user-menu-button").click();
  await expect(page.getByTestId("user-menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("user-menu")).toBeHidden();
  const inputMs = await longestInputResponse(page);

  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/shell-performance.json", `${JSON.stringify({ budget: BUDGET, loadsPerKind: LOADS_PER_KIND, pages: results, inputMs }, null, 2)}\n`);

  for (const [kind, result] of Object.entries(results)) {
    expect(result.p95LoadMs, `${kind}: p95 load`).toBeLessThanOrEqual(BUDGET.p95LoadMs);
    expect(result.maxLcpMs, `${kind}: Largest Contentful Paint`).toBeLessThanOrEqual(BUDGET.lcpMs);
  }
  expect(inputMs, "input response").toBeLessThanOrEqual(BUDGET.inputMs);
});
