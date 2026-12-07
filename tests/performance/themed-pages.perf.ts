// F-050 T033 (TS-20; NFR-PERF-02, FR-012, FR-015, SC-008): the speed of every re-themed screen and of the style guide.
// `npm run test:perf:themed`.
// Binding: at least 95% of 20 loads of each page show their content within 3 s; no page asks for a font file.
// Reported, not failing, until NFR-PERF-11 and FE-32 are confirmed: the largest content time against 2.5 s, the response to
// one click against 200 ms and the layout shift against 0.1. Also reported: every network request of each page, by type.
// Figures: test-results/themed-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, type DesignScreen } from "../e2e/design-screens";
import { signInAsSeeded, webMode } from "../e2e/framework-support";
import { acceptPrivacyNoticeIfShown } from "../e2e/support";

const RUNS = 20;
const BUDGET = { p95LoadMs: 3000, reportedLcpMs: 2500, reportedInputMs: 200, reportedLayoutShift: 0.1, fontRequests: 0 };
/** The identity mock limits sign-ins per minute (F-004); each user after the first waits it out, outside any measurement. */
const IDENTITY_MOCK_WINDOW_MS = 61_000;

test.skip(webMode() !== "simulated", "The themed screens are measured in the simulated build only.");

/** The style guide is measured as one more screen, opened by the same user as the stakeholder list. */
const STYLE_GUIDE_SCREEN = (user: string): DesignScreen => ({
  id: "style-guide",
  row: 23,
  states: ["style guide"],
  feature: "F-050",
  user,
  open: async (page) => { await expect(page.getByRole("heading", { level: 1, name: "Design system" })).toBeVisible(); },
});

function p95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(0.95 * sorted.length) - 1];
}

interface PageFigures {
  loadsMs: number[];
  p95Ms: number;
  lcpMs: number;
  layoutShift: number;
  inputMs: number | null;
  requestsByType: Record<string, number>;
  fontRequests: number;
}

/** Collects the largest content time and the layout shift the browser reports, from before the page's own code runs. */
async function observeWebVitals(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const vitals = { lcp: 0, shift: 0, input: 0 };
    (window as unknown as { __vitals: typeof vitals }).__vitals = vitals;
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) vitals.lcp = entry.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) if (!entry.hadRecentInput) vitals.shift += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) vitals.input = Math.max(vitals.input, entry.duration); }).observe({ type: "event", durationThreshold: 16, buffered: true } as PerformanceObserverInit);
  });
}

async function vitalsOf(page: Page): Promise<{ lcp: number; shift: number; input: number }> {
  return page.evaluate(() => (window as unknown as { __vitals: { lcp: number; shift: number; input: number } }).__vitals);
}

async function measure(page: Page, screen: DesignScreen, path: string | null): Promise<PageFigures> {
  const requestsByType: Record<string, number> = {};
  const count = (request: { resourceType: () => string }) => { requestsByType[request.resourceType()] = (requestsByType[request.resourceType()] ?? 0) + 1; };
  page.on("request", count);
  const loadsMs: number[] = [];
  let lcpMs = 0;
  let layoutShift = 0;
  for (let run = 0; run < RUNS; run += 1) {
    const started = Date.now();
    await page.goto(path ?? "/");
    await screen.open(page);
    loadsMs.push(Date.now() - started);
    const vitals = await vitalsOf(page);
    lcpMs = Math.max(lcpMs, vitals.lcp);
    layoutShift = Math.max(layoutShift, vitals.shift);
  }
  // One click on a harmless control, so the browser has an input to time.
  let inputMs: number | null = null;
  const menu = page.getByTestId("user-menu-button");
  if (await menu.isVisible().catch(() => false)) {
    await menu.click();
    inputMs = (await vitalsOf(page)).input;
  }
  page.off("request", count);
  return { loadsMs, p95Ms: p95(loadsMs), lcpMs, layoutShift, inputMs, requestsByType, fontRequests: requestsByType.font ?? 0 };
}

const results: Record<string, PageFigures | typeof BUDGET> = { budget: BUDGET };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/themed-performance.json", `${JSON.stringify({ runs: RUNS, ...results }, null, 2)}\n`);
});

/** The screens grouped by the user who signs in, in the order of the list, so each user signs in once. */
// F-050's own 12 screens (the head of the list) until F-051 T033 measures every entry and raises the time limit.
const SIGNED_IN = DESIGN_SCREENS.slice(0, 12).filter((screen) => screen.user !== null);
const USERS = [...new Set(SIGNED_IN.map((screen) => screen.user as string))];

test("the sign-in page meets the page-load budget", async ({ page }) => {
  await observeWebVitals(page);
  const screen = DESIGN_SCREENS.find((candidate) => candidate.user === null)!;
  const figures = await measure(page, screen, null);
  results[screen.id] = figures;
  expect(figures.p95Ms, `${screen.id}: p95 page load`).toBeLessThanOrEqual(BUDGET.p95LoadMs);
  expect(figures.fontRequests, `${screen.id}: font requests`).toBe(BUDGET.fontRequests);
});

USERS.forEach((user, index) => {
  test(`the screens of user ${index + 1} meet the page-load budget`, async ({ page }) => {
    if (index > 0) await page.waitForTimeout(IDENTITY_MOCK_WINDOW_MS);
    await observeWebVitals(page);
    await page.goto("/");
    await signInAsSeeded(page, user);
    await acceptPrivacyNoticeIfShown(page);
    const own = SIGNED_IN.filter((screen) => screen.user === user);
    // The style guide is measured with the first user, who can sign in to the shell.
    const screens = index === 0 ? [...own, STYLE_GUIDE_SCREEN(user)] : own;
    for (const screen of screens) {
      const path = screen.id === "style-guide" ? "/design-system" : null;
      const figures = await measure(page, screen, path);
      results[screen.id] = figures;
      expect(figures.p95Ms, `${screen.id}: p95 page load`).toBeLessThanOrEqual(BUDGET.p95LoadMs);
      expect(figures.fontRequests, `${screen.id}: font requests`).toBe(BUDGET.fontRequests);
    }
  });
});
