// F-027 T039 (T-UI-02; FR-025, NFR-UX-01, NFR-UX-03 to NFR-UX-06): the Dashboards screen passes the automated
// accessibility checks in its states at a desktop, a small laptop and a phone width, every figure is reached by keyboard
// with a visible focus ring, every chart has a table twin and the columns follow FS section 9.7.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { moveTo, signInAsSeeded } from "./framework-support";
import { areaCard, figuresOf, inFilters, nextView, openDashboards, type ViewReply } from "./dashboards-support";

const WIDTHS = [[1440, 900], [1024, 768], [390, 844]] as const;
const VIEW_ADDRESS = /\/api\/v1\/dashboards\/(executive|board|engager)(\?|$)/;
const CHART_CARDS = [
  { name: "Current risks", area: "current-risks" },
  { name: "Engagement activity", area: "engagement-activity" },
  { name: "Outstanding commitments", area: "outstanding-commitments" },
];

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings, label).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page, label: string): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBeLessThanOrEqual(0);
}

/** Signs an executive in, answers the view request with `answer` instead of the hub, and opens Dashboards. */
async function openWithReply(page: Page, answer: (route: Route) => Promise<void>): Promise<void> {
  await signInAsSeeded(page, FIXED_VIEWERS["V4-EXEC-RES"]);
  await page.route(VIEW_ADDRESS, answer);
  await moveTo(page, "/dashboards");
}

type ChangeableReply = ViewReply & { refresh: { lastRefreshFailed: boolean } };

/** Opens Dashboards, then gives the Board tab the hub's own first reply, changed by `change`. */
async function openChanged(page: Page, change: (reply: ChangeableReply) => void): Promise<void> {
  const reply = (await openDashboards(page, "V4-EXEC-RES")) as unknown as ChangeableReply;
  change(reply);
  await page.route(VIEW_ADDRESS, (route) => route.fulfill({ json: reply }));
  await page.getByRole("tab", { name: "Board" }).click();
}

const problem = (status: number, type: string) => (route: Route) =>
  route.fulfill({ status, contentType: "application/problem+json", body: JSON.stringify({ type: `urn:srih:problem:${type}`, title: type }) });

for (const [width, height] of WIDTHS) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const viewer of ["V4-EXEC-RES", "V1-NET-ENG-GEN"] as const) {
      test(`nfr_ux_01 the view of ${viewer} has no accessibility violations and no sideways scroll`, async ({ page }) => {
        let reply = await openDashboards(page, viewer);
        await expect(areaCard(page, "Key relationships")).toBeVisible();
        // An engager starts on their own records, which may be none: that state is checked too, then everyone's.
        if (reply.view === "engager") {
          await expectNoViolations(page, "own records");
          await inFilters(page, async () => {
            reply = await nextView(page, () => page.getByRole("button", { name: "Everyone" }).click());
          });
        }
        await expectNoViolations(page, "with data");
        await expectNoSidewaysScroll(page, "with data");
        // An area with nothing to count shows its empty state, not a chart.
        const charts = CHART_CARDS.filter((card) => figuresOf(reply, card.area).length > 0);
        expect(charts.length).toBeGreaterThan(0);
        for (const { name } of charts) await areaCard(page, name).getByRole("button", { name: "Show as table" }).click();
        for (const { name } of charts) await expect(areaCard(page, name).getByRole("table"), name).toBeVisible();
        await expectNoViolations(page, "table twins");
        await expectNoSidewaysScroll(page, "table twins");
      });
    }

    test("nfr_ux_01 the open drill-through has no accessibility violations", async ({ page }) => {
      await openDashboards(page, "V4-EXEC-RES");
      await areaCard(page, "Current risks").getByRole("button", { name: /open the rows$/ }).first().click();
      await expect(page.getByRole("dialog").getByTestId("figure-row").first()).toBeVisible();
      await expectNoViolations(page, "drill-through");
      await expectNoSidewaysScroll(page, "drill-through");
    });

    test("nfr_ux_06 the cards are in two columns on a desktop and in one below it", async ({ page }) => {
      await openDashboards(page, "V4-EXEC-RES");
      const left = (await areaCard(page, "Key relationships").boundingBox())!;
      const right = (await areaCard(page, "Current risks").boundingBox())!;
      if (width >= 1200) expect(right.x).toBeGreaterThan(left.x + left.width);
      else {
        expect(Math.round(right.x)).toBe(Math.round(left.x));
        expect(right.y).toBeGreaterThan(left.y);
      }
    });
  });
}

test("nfr_ux_01 loading keeps the tabs and filters usable and has no violations", async ({ page }) => {
  await openWithReply(page, () => new Promise<void>(() => {}));
  await expect(page.getByTestId("skeleton").first()).toBeVisible();
  await expect(page.getByRole("tab", { name: "Board" })).toBeEnabled();
  await expect(page.getByLabel("Period")).toBeEnabled();
  await expectNoViolations(page, "loading");
});

test("fr_005 a viewer with nothing to see is told so, with no action", async ({ page }) => {
  await openChanged(page, (reply) => { for (const area of reply.areas) Object.assign(area, { figures: [], escalated: area.escalated && [] }); });
  await expect(areaCard(page, "Current risks").getByTestId("empty-state")).toHaveText("Nothing to show here yet.");
  await expect(areaCard(page, "Current risks").getByRole("button", { name: "Clear filters" })).toHaveCount(0);
  await expectNoViolations(page, "empty");
});

test("fr_008 a failed refresh is called out above the figures", async ({ page }) => {
  await openChanged(page, (reply) => { reply.refresh.lastRefreshFailed = true; });
  await expect(page.getByRole("note").filter({ hasText: "Figures may be out of date: the last refresh failed." })).toBeVisible();
  await expect(areaCard(page, "Current risks")).toBeVisible();
  await expectNoViolations(page, "refresh failed");
});

const ERRORS = [
  { status: 403, type: "not_allowed", words: "You do not have access to this." },
  { status: 429, type: "throttled", words: "Dashboards are busy right now." },
  { status: 503, type: "unavailable", words: "Dashboards are not available right now. The rest of the hub still works." },
  { status: 503, type: "log_unavailable", words: "The hub could not record this request, so nothing is shown." },
];

for (const error of ERRORS) {
  test(`nfr_ux_10 the ${error.type} state shows words and no figure`, async ({ page }) => {
    await openWithReply(page, problem(error.status, error.type));
    await expect(page.getByRole("alert")).toContainText(error.words);
    await expect(page.getByTestId("kpi-strip")).toHaveCount(0);
    await expectNoViolations(page, error.type);
  });
}

/** Presses Tab and says what got the focus and whether it shows a ring. */
async function tabOn(page: Page): Promise<{ name: string; ringed: boolean }> {
  await page.keyboard.press("Tab");
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const name = element.getAttribute("aria-label") ?? (element as HTMLSelectElement).labels?.[0]?.textContent ?? element.textContent ?? "";
    return { name, ringed: getComputedStyle(element).outlineStyle !== "none" };
  });
}

test("nfr_ux_05 tabs, filters and every figure are reached by keyboard in order, each with a visible focus ring", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await expect(areaCard(page, "Key relationships")).toBeVisible();
  const figures = await page.getByRole("button", { name: /open the rows$/ }).count();
  expect(figures).toBeGreaterThan(0);
  await page.getByRole("tab", { name: "Executive" }).focus();
  const reached: string[] = [];
  const unringed: string[] = [];
  let figuresReached = 0;
  // The other controls between the figures are far fewer than 40.
  for (let press = 0; press < figures + 40 && figuresReached < figures; press += 1) {
    const focused = await tabOn(page);
    reached.push(focused.name);
    if (!focused.ringed) unringed.push(focused.name);
    if (focused.name.endsWith("open the rows")) figuresReached += 1;
  }
  expect(unringed).toEqual([]);
  expect(reached.slice(0, 3)).toEqual(["Role", "Topic", "Organisation"]);
  expect(figuresReached).toBe(figures);
});

test("nfr_ux_05 a drill-through row's link is reached by keyboard with a visible focus ring", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await areaCard(page, "Current risks").getByRole("button", { name: /open the rows$/ }).first().press("Enter");
  await expect(page.getByRole("dialog").getByTestId("figure-row").first()).toBeVisible();
  let focused = await tabOn(page);
  for (let press = 0; press < 10 && !focused.name.startsWith("Open "); press += 1) focused = await tabOn(page);
  expect(focused.name).toMatch(/^Open /);
  expect(focused.ringed).toBe(true);
});

for (const [width, height] of WIDTHS) {
  test(`nfr_ux_05 the Export menu works by keyboard and has no violations at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openDashboards(page, "V4-EXEC-RES");
    const button = page.getByRole("button", { name: "Export", exact: true });
    await button.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Excel" })).toBeFocused();
    await expect(page.getByRole("menuitem", { name: "PowerPoint" })).toBeInViewport({ ratio: 1 });
    await expectNoViolations(page, "export menu");
    await expectNoSidewaysScroll(page, "export menu");
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("menuitem", { name: "PowerPoint" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Excel" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(button).toBeFocused();
  });
}

test("nfr_ux_10 a failed export says why and saves nothing", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await page.route("**/api/v1/dashboards/executive/exports", problem(503, "unavailable"));
  let saved = 0;
  page.on("download", () => { saved += 1; });
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("menuitem", { name: "Excel" }).click();
  await expect(page.getByRole("note").filter({ hasText: "Dashboards are not available right now." })).toBeVisible();
  await expect(areaCard(page, "Current risks")).toBeVisible();
  await expectNoViolations(page, "export failed");
  expect(saved).toBe(0);
});

test("nfr_ux_01 filters that match nothing have no violations", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await page.getByLabel("Period").selectOption({ label: "Custom" });
  await page.getByLabel("From", { exact: true }).fill("2020-01-01");
  await nextView(page, () => page.getByLabel("To", { exact: true }).fill("2020-01-31"));
  await expect(areaCard(page, "Current risks").getByTestId("empty-state")).toHaveText("No records match these filters.");
  await expectNoViolations(page, "no match");
});
