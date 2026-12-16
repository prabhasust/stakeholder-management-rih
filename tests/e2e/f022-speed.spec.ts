// F-022 T067 (T-SPEED-01, T-SPEED-03, T-SPEED-04; NFR-001, NFR-PERF-02, NFR-PERF-03, SC-010): each new page shows its content within 3 seconds and each search answers
// within 5 seconds, five loads each, on the Local pack. A planted 3.5 s delay on one getIssue and one getPosition read, and a search held past 5 s, make the same check
// report the page over budget, so the check is known to be able to fail. No page or dialog asks for a font file (WVR-PERF-01 keeps the 95% run over many loads out).
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (implementation-notes.md).
import { expect, test, type Page } from "@playwright/test";
import { laidIssue, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });

const PAGE_BUDGET_MS = 3000;
const SEARCH_BUDGET_MS = 5000;
const LOADS = 5;
const owner = () => messageLayout().userIds.owner;

/** Each page and the part of it that shows when it has loaded. The worst cases are the plan's: the issue raised from the large meeting and the pricing position. */
const PAGES: Array<{ name: string; path: () => string; ready: string }> = [
  { name: "issue list", path: () => "/issues", ready: "issue-list" },
  { name: "issue page", path: () => `/issues/${laidIssue("ML-101").id}`, ready: "issue-page" },
  { name: "issue page, large meeting", path: () => `/issues/${laidIssue("ML-109").id}`, ready: "issue-page" },
  { name: "library", path: () => "/positions", ready: "library" },
  { name: "position page", path: () => `/positions/${laidPosition("ML-208").id}`, ready: "position-page" },
  { name: "position page, most history", path: () => `/positions/${laidPosition("ML-207").id}`, ready: "position-page" },
];

/** Milliseconds from asking for the address to its first content being shown. */
async function loadTime(page: Page, path: string, ready: string): Promise<number> {
  const started = Date.now();
  await page.goto(path);
  await expect(page.getByTestId(ready).first()).toBeVisible({ timeout: 15_000 });
  return Date.now() - started;
}

for (const screen of PAGES) {
  test(`t_speed_01 ${screen.name} shows its content in under 3 seconds, ${LOADS} loads`, async ({ page }) => {
    await signInAsSeeded(page, owner());
    const times: number[] = [];
    for (let load = 0; load < LOADS; load += 1) times.push(await loadTime(page, screen.path(), screen.ready));
    expect(times.filter((milliseconds) => milliseconds > PAGE_BUDGET_MS), `load times in ms: ${times.join(", ")}`).toEqual([]);
  });
}

for (const search of [
  { name: "issue search", address: "/issues", box: "Search issues", route: "**/api/v1/issues/search*", ready: "issue-list" },
  { name: "library search", address: "/positions", box: "Search positions", route: "**/api/v1/positions/search*", ready: "library" },
]) {
  test(`t_speed_01 ${search.name} answers in under 5 seconds, ${LOADS} searches`, async ({ page }) => {
    await signInAsSeeded(page, owner());
    await moveTo(page, search.address);
    const times: number[] = [];
    for (let run = 0; run < LOADS; run += 1) {
      const started = Date.now();
      // The page is already showing its list, so the time is to the search reply, not to the list being there.
      const reply = page.waitForResponse((response) => response.url().includes(`${search.address === "/issues" ? "/api/v1/issues" : "/api/v1/positions"}/search`), { timeout: 15_000 });
      await page.getByRole("searchbox", { name: search.box }).fill(run % 2 === 0 ? "connection" : "message");
      await page.keyboard.press("Enter");
      await reply;
      await expect(page.getByTestId(search.ready)).toBeVisible({ timeout: 15_000 });
      times.push(Date.now() - started);
    }
    expect(times.filter((milliseconds) => milliseconds > SEARCH_BUDGET_MS), `search times in ms: ${times.join(", ")}`).toEqual([]);
  });
}

test("t_speed_03 planted delay: a getIssue and a getPosition reply held 3.5 s are reported over budget by the same check", async ({ page }) => {
  await signInAsSeeded(page, owner());
  for (const [pattern, path, ready] of [
    [`**/api/v1/issues/${laidIssue("ML-101").id}*`, `/issues/${laidIssue("ML-101").id}`, "issue-page"],
    [`**/api/v1/positions/${laidPosition("ML-208").id}*`, `/positions/${laidPosition("ML-208").id}`, "position-page"],
  ] as const) {
    await page.route(pattern, async (route) => { await new Promise((resolve) => setTimeout(resolve, PAGE_BUDGET_MS + 500)); await route.continue(); });
    const milliseconds = await loadTime(page, path, ready);
    expect(milliseconds > PAGE_BUDGET_MS, `took ${milliseconds} ms`).toBe(true);
    await page.unroute(pattern);
    expect(await loadTime(page, path, ready), "passes again when the delay is removed").toBeLessThanOrEqual(PAGE_BUDGET_MS);
  }
});

test("t_speed_03 planted delay: a search held past 5 s is reported over budget", async ({ page }) => {
  await signInAsSeeded(page, owner());
  await moveTo(page, "/issues");
  await page.route("**/api/v1/issues/search*", async (route) => { await new Promise((resolve) => setTimeout(resolve, SEARCH_BUDGET_MS + 500)); await route.continue(); });
  const started = Date.now();
  const reply = page.waitForResponse((response) => response.url().includes("/api/v1/issues/search"), { timeout: 20_000 });
  await page.getByRole("searchbox", { name: "Search issues" }).fill("connection");
  await page.keyboard.press("Enter");
  await reply;
  await expect(page.getByTestId("issue-list")).toBeVisible({ timeout: 20_000 });
  expect(Date.now() - started > SEARCH_BUDGET_MS).toBe(true);
});

test("t_speed_04 no page or dialog asks for a font file, and a planted font request is found", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => { if (/\.(woff2?|ttf|otf)(\?|$)/i.test(request.url()) || request.resourceType() === "font") fonts.push(request.url()); });
  await signInAsSeeded(page, owner());
  for (const screen of PAGES) {
    await moveTo(page, screen.path());
    await expect(page.getByTestId(screen.ready).first()).toBeVisible({ timeout: 15_000 });
  }
  expect(fonts, "font requests").toEqual([]);
  // The check can fail: a font file asked for from the page is seen by the same listener.
  await page.evaluate(() => fetch("/planted-font.woff2").catch(() => undefined));
  expect(fonts.length, "the planted request is found").toBeGreaterThan(0);
});
