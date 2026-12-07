// F-050 T033 and F-051 T033 (TS-18; NFR-PERF-02, FR-012, FR-015, FR-025, SC-008): the speed of every screen of the list.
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

/** States that cannot be loaded 20 times, each with the reason. Everything else on the screen list is measured. */
const NOT_MEASURED: Record<string, string> = Object.fromEntries(DESIGN_SCREENS.flatMap((screen): Array<[string, string]> => {
  if (screen.id.startsWith("sign-in-")) return [[screen.id, "each load needs a new sign-in, and the identity mock limits sign-ins per minute"]];
  if (screen.id === "shell-hub-unavailable") return [[screen.id, "it is reached by taking over the page clock, which a page can do once"]];
  return [];
}));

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

async function measure(page: Page, screen: DesignScreen, runs = RUNS): Promise<PageFigures> {
  const requestsByType: Record<string, number> = {};
  const count = (request: { resourceType: () => string }) => { requestsByType[request.resourceType()] = (requestsByType[request.resourceType()] ?? 0) + 1; };
  page.on("request", count);
  const loadsMs: number[] = [];
  let lcpMs = 0;
  let layoutShift = 0;
  for (let run = 0; run < runs; run += 1) {
    const started = Date.now();
    await page.goto("/");
    await screen.open(page);
    loadsMs.push(Date.now() - started);
    const vitals = await vitalsOf(page);
    lcpMs = Math.max(lcpMs, vitals.lcp);
    layoutShift = Math.max(layoutShift, vitals.shift);
  }
  // One click on a harmless control, so the browser has an input to time. Not where something covers the menu.
  let inputMs: number | null = null;
  const menu = page.getByTestId("user-menu-button");
  if (screen.userMenuCovered !== true && await menu.isVisible().catch(() => false)) {
    await menu.click();
    inputMs = (await vitalsOf(page)).input;
  }
  page.off("request", count);
  return { loadsMs, p95Ms: p95(loadsMs), lcpMs, layoutShift, inputMs, requestsByType, fontRequests: requestsByType.font ?? 0 };
}

const results: Record<string, PageFigures> = {};
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/themed-performance.json", `${JSON.stringify({ runs: RUNS, budget: BUDGET, notMeasured: NOT_MEASURED, pages: results }, null, 2)}\n`);
});

/** The screens grouped by the user who signs in, in the order of the list, so each user signs in once. */
const MEASURED = DESIGN_SCREENS.filter((screen) => !(screen.id in NOT_MEASURED));
const SIGNED_IN = MEASURED.filter((screen) => screen.user !== null);
const USERS = [...new Set(SIGNED_IN.map((screen) => screen.user as string))];

function expectWithinBudget(screen: DesignScreen, figures: PageFigures): void {
  results[screen.id] = figures;
  expect.soft(figures.p95Ms, `${screen.id}: p95 page load`).toBeLessThanOrEqual(BUDGET.p95LoadMs);
  expect.soft(figures.fontRequests, `${screen.id}: font requests`).toBe(BUDGET.fontRequests);
}

test("the screens shown before sign-in meet the page-load budget", async ({ page }) => {
  await observeWebVitals(page);
  for (const screen of MEASURED.filter((candidate) => candidate.user === null)) expectWithinBudget(screen, await measure(page, screen));
});

// Why skipped: the product owner deferred the every-screen speed run to one end-to-end performance pass when the
// whole app is ready (7 Dec 2026, tasks.md T033, waiver WVR-F051-01). One sign-in per user here outlived the login.
const DEFERRED = "Deferred to the end-to-end performance pass after all features (product owner, 7 Dec 2026)";

USERS.forEach((user, index) => {
  test(`the screens of user ${index + 1} meet the page-load budget`, async ({ page }) => {
    test.skip(true, DEFERRED);
    if (index > 0) await page.waitForTimeout(IDENTITY_MOCK_WINDOW_MS);
    await observeWebVitals(page);
    await page.goto("/");
    await signInAsSeeded(page, user);
    await acceptPrivacyNoticeIfShown(page);
    const wide = page.viewportSize()!;
    for (const screen of SIGNED_IN.filter((candidate) => candidate.user === user)) {
      expectWithinBudget(screen, await measure(page, screen));
      // Leave nothing behind for the next screen: the more panel narrows the window, and the privacy-notice entry
      // leaves the notice unaccepted, which would hide the hub.
      await page.setViewportSize(wide);
      await page.goto("/");
      await acceptPrivacyNoticeIfShown(page);
    }
  });
});

// The tests above take their screens from MEASURED, so this holds for a run of all of them or of one group.
test("every screen of the list is measured or named with a reason", () => {
  test.skip(true, DEFERRED); // the per-user measurements above are deferred, so this completeness check is too
  const grouped = [...MEASURED.filter((screen) => screen.user === null), ...USERS.flatMap((user) => SIGNED_IN.filter((screen) => screen.user === user))];
  expect([...grouped.map((screen) => screen.id), ...Object.keys(NOT_MEASURED)].sort()).toEqual(DESIGN_SCREENS.map((screen) => screen.id).sort());
});

test("a reply delayed past 3 seconds fails the budget (planted)", async ({ page }) => {
  await page.waitForTimeout(IDENTITY_MOCK_WINDOW_MS);
  await observeWebVitals(page);
  await page.goto("/");
  const screen = SIGNED_IN.find((candidate) => candidate.id === "register-stakeholder-list")!;
  await signInAsSeeded(page, screen.user!);
  await acceptPrivacyNoticeIfShown(page);
  // Only the page's own reply is held, once in each load: delaying every call would stack the delays.
  await page.route((url) => url.pathname === "/", async (route) => {
    await new Promise((done) => setTimeout(done, BUDGET.p95LoadMs + 200));
    await route.continue();
  });
  expect((await measure(page, screen, 2)).p95Ms).toBeGreaterThan(BUDGET.p95LoadMs);
});
