// F-027 T045 (T-UI-03; contracts/dashboards-ui.md section 7): the 22 review pictures, from the started system, at 1440 by
// 900 and 390 by 844, with a pass at 1024 by 768 for the views with data. States that cannot be brought about from the
// browser (loading, each failure, a failed refresh, too many rows, a saved value no longer open) are made by changing
// that one reply on its way to the screen. Take them with DASH_SHOTS=take; a normal run only checks that none is
// missing. Synthetic data only.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Page, type Route } from "@playwright/test";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { areaCard, firstCounted, inFilters, nextView, openDashboards, reportsKey, type ViewReply } from "./dashboards-support";
import { waitUntilLoaded } from "./design-screens";
import { moveTo, signInAsSeeded } from "./framework-support";

const folder = "specs/027-dashboards-and-role-based/evidence/screens";
const SIZES = [[1440, 900], [390, 844]] as const;
const SANITY_SIZE = [1024, 768] as const;
const VIEW_ADDRESS = /\/api\/v1\/dashboards\/(executive|board|engager)(\?|$)/;
const EXECUTIVE = "V4-EXEC-RES";
const ENGAGER = "V1-NET-ENG-GEN";

type ValueSet = "light" | "dark" | "contrast";
type Size = readonly [number, number];

interface Picture {
  number: number;
  id: string;
  sets?: readonly ValueSet[];
  sizes?: readonly Size[];
  /** Brings the screen into the state to be shot. The returned step, if any, tidies up after the picture. */
  show: (page: Page) => Promise<void | (() => Promise<void>)>;
}

// ----- states of a view -----

/** Opens a view's address without waiting for its reply, for the states in which there is none to show. */
async function openAt(page: Page, path: string): Promise<void> {
  await signInAsSeeded(page, FIXED_VIEWERS[EXECUTIVE]);
  await moveTo(page, path);
}

async function loading(page: Page, view: string): Promise<void> {
  // Never answered, so the screen stays as it is while it waits.
  await page.route(VIEW_ADDRESS, () => undefined);
  await openAt(page, `/dashboards/${view}`);
  await expect(page.getByTestId("skeleton").first()).toBeVisible();
}

async function failing(page: Page, status: number, type: string, headers: Record<string, string> = {}): Promise<void> {
  await page.route(VIEW_ADDRESS, (route) => route.fulfill({
    status, headers, contentType: "application/problem+json", body: JSON.stringify({ type: `urn:srih:problem:${type}`, status }),
  }));
  await openAt(page, "/dashboards/executive");
  await expect(page.getByRole("alert")).toBeVisible();
}

/** Answers each view request with the real reply, changed by `change`. */
async function changedView(page: Page, change: (reply: Record<string, any>) => void): Promise<void> { // eslint-disable-line @typescript-eslint/no-explicit-any -- the reply is only edited
  await page.route(VIEW_ADDRESS, async (route: Route) => {
    const response = await route.fetch();
    const reply = await response.json();
    change(reply);
    await route.fulfill({ response, json: reply });
  });
}

const noFigures = (reply: Record<string, any>) => { // eslint-disable-line @typescript-eslint/no-explicit-any -- as above
  for (const area of reply.areas) {
    area.figures = [];
    if (area.escalated) area.escalated = [];
  }
};

async function drilledAndPaged(page: Page): Promise<void> {
  const reply = await openDashboards(page, EXECUTIVE);
  const figure = reply.areas.flatMap((area) => (area.area === "engagement-activity" ? area.figures : [])).find((candidate) => candidate.count > 25)!;
  await areaCard(page, "Engagement activity").getByRole("button", { name: new RegExp(`^${figure.label}, ${figure.count} `) }).click();
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: "Next" }).click();
  await expect(panel.getByTestId("list-showing")).toContainText("26");
}

async function focusedFigure(page: Page): Promise<void> {
  const reply: ViewReply = await openDashboards(page, EXECUTIVE);
  const { button } = firstCounted(page, reply, "current-risks", "Current risks");
  await button.focus();
  // A step back and forward again, so the ring is the keyboard's own.
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
}

// ----- the personal views, on the stakeholder list -----

const list = (page: Page) => page.getByTestId("stakeholder-list");
const openViewsMenu = (page: Page) => list(page).getByRole("button", { name: "Views", exact: true }).click();

async function openStakeholders(page: Page): Promise<void> {
  await signInAsSeeded(page, FIXED_VIEWERS[ENGAGER]);
  await moveTo(page, "/stakeholders");
  await list(page).getByRole("button", { name: "Table", exact: true }).click();
  await expect(list(page).locator("[data-stakeholder-id]").first()).toBeVisible();
}

/** Saves a view of the list as it is, and returns the step that deletes it again. */
async function savedView(page: Page, chart: string): Promise<() => Promise<void>> {
  const name = `Cooling relationships ${Date.now() % 100_000}`;
  await openStakeholders(page);
  await list(page).getByTestId("list-filters").getByLabel("Filter by relationship status").selectOption("cooling");
  await openViewsMenu(page);
  await page.getByRole("menuitem", { name: "Save current filters…" }).click();
  const dialog = page.getByRole("dialog", { name: "Save current filters" });
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByLabel("Chart").selectOption({ label: chart });
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);

  return async () => {
    await page.keyboard.press("Escape");
    await openViewsMenu(page);
    await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  };
}

const chartOf = (page: Page) => list(page).getByTestId("view-chart");

async function menuOverChart(page: Page) {
  const remove = await savedView(page, "Organisation");
  await expect(chartOf(page).getByTestId("status-row").first()).toBeVisible();
  await openViewsMenu(page);
  await expect(page.getByRole("menu", { name: "Views" })).toBeVisible();
  return remove;
}

async function dialogWithError(page: Page) {
  await openStakeholders(page);
  await openViewsMenu(page);
  await page.getByRole("menuitem", { name: "Save current filters…" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter a name.")).toBeVisible();
}

async function listWithChart(page: Page) {
  const remove = await savedView(page, "Organisation");
  await expect(chartOf(page).getByTestId("status-row").first()).toBeVisible();
  return remove;
}

async function tooManyRows(page: Page) {
  await page.route(/\/api\/v1\/register\/stakeholders\?/, async (route) => {
    const asked = new URL(route.request().url()).searchParams;
    // Only the chart's own reads ask for 100 rows of both kinds.
    if (asked.get("pageSize") !== "100" || asked.has("kind") || asked.has("personType")) return route.continue();
    const from = Number(asked.get("cursor") ?? 0);
    const cards = Array.from({ length: 100 }, (_unused, index) => ({ id: `row-${from + index}`, kind: "person", personStatus: "active", personType: "external", lastContact: null, primaryOwner: null }));
    return route.fulfill({ json: { cards, pageSize: 100, nextCursor: String(from + 100) } });
  });
  const remove = await savedView(page, "Status");
  await expect(chartOf(page)).toContainText("Too many rows to chart. Narrow the filters.");
  return remove;
}

async function unavailableValues(page: Page) {
  const remove = await savedView(page, "Organisation");
  await page.route(/\/api\/v1\/personal-views\/[0-9a-f-]{36}$/, async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), someValuesUnavailable: true } });
  });
  await openViewsMenu(page);
  await page.getByRole("menuitemradio").last().click();
  await expect(page.getByText("Some saved filter values are no longer available")).toBeVisible();
  return remove;
}

const ALL_SETS = ["light", "dark", "contrast"] as const;
const WITH_SANITY = [...SIZES, SANITY_SIZE];
const dataOf = (number: number, id: string, viewer: typeof EXECUTIVE | typeof ENGAGER, path: string): Picture => ({
  number, id, sets: ALL_SETS, sizes: WITH_SANITY,
  show: async (page) => { await openDashboards(page, viewer, path); },
});

const PICTURES: Picture[] = [
  dataOf(1, "executive-data", EXECUTIVE, "/dashboards/executive"),
  dataOf(2, "board-data", EXECUTIVE, "/dashboards/board"),
  dataOf(3, "engager-data", ENGAGER, "/dashboards/engager"),
  { number: 4, id: "executive-loading", show: (page) => loading(page, "executive") },
  { number: 5, id: "board-loading", show: (page) => loading(page, "board") },
  { number: 6, id: "engager-loading", show: (page) => loading(page, "engager") },
  {
    number: 7, id: "view-empty",
    show: async (page) => {
      await changedView(page, noFigures);
      await openDashboards(page, EXECUTIVE);
      await expect(page.getByText("Nothing to show here yet.").first()).toBeVisible();
    },
  },
  {
    number: 8, id: "view-no-match",
    show: async (page) => {
      await openDashboards(page, EXECUTIVE);
      await changedView(page, noFigures);
      const role = reportsKey.filterCases.find((candidate) => candidate.filterCaseId === "FC-ROLE")!.role!;
      await inFilters(page, () => nextView(page, () => page.getByLabel("Role", { exact: true }).selectOption(role)));
      await expect(page.getByText("No records match these filters.").first()).toBeVisible();
    },
  },
  { number: 9, id: "error-not-allowed", show: (page) => failing(page, 403, "not_allowed") },
  { number: 10, id: "error-throttled", show: (page) => failing(page, 429, "throttled", { "Retry-After": "30" }) },
  { number: 11, id: "error-timeout", show: (page) => failing(page, 504, "timeout") },
  { number: 12, id: "error-unavailable", show: (page) => failing(page, 503, "unavailable") },
  { number: 13, id: "error-bad-data", show: (page) => failing(page, 502, "bad_data") },
  {
    number: 14, id: "refresh-failed",
    show: async (page) => {
      await changedView(page, (reply) => { reply.refresh.lastRefreshFailed = true; });
      await openDashboards(page, EXECUTIVE);
      await expect(page.getByText("Figures may be out of date: the last refresh failed.")).toBeVisible();
    },
  },
  { number: 15, id: "drill-through-paged", show: drilledAndPaged },
  {
    number: 16, id: "export-menu-and-board-pack",
    show: async (page) => {
      await openDashboards(page, EXECUTIVE, "/dashboards/board");
      await expect(page.getByRole("button", { name: "Produce board pack" })).toBeVisible();
      await page.getByRole("button", { name: "Export", exact: true }).click();
      await expect(page.getByRole("menuitem", { name: "Excel" })).toBeVisible();
    },
  },
  { number: 17, id: "figure-focus", show: focusedFigure },
  { number: 18, id: "views-menu", sets: ALL_SETS, show: menuOverChart },
  { number: 19, id: "save-view-error", show: dialogWithError },
  { number: 20, id: "list-with-chart", show: listWithChart },
  { number: 21, id: "too-many-rows", show: tooManyRows },
  { number: 22, id: "values-unavailable", show: unavailableValues },
];

const pictureOf = (picture: Picture, set: ValueSet, width: number) =>
  `${folder}/${String(picture.number).padStart(2, "0")}-${picture.id}-${set}-${width}.png`;

/** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values. */
async function wearValueSet(page: Page, set: ValueSet): Promise<void> {
  if (set === "light") return;
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

async function shoot(page: Page, path: string, isLoading: boolean): Promise<void> {
  if (!isLoading) await waitUntilLoaded(page);
  await page.waitForTimeout(600);
  await page.mouse.move(0, 0);
  // A phone shows little above the fold, so its pictures of screens take the whole page; a dialog is shot as seen.
  const wholePage = page.viewportSize()!.width < 768 && (await page.getByRole("dialog").count()) === 0;
  await page.screenshot({ path, animations: "disabled", fullPage: wholePage });
}

test.describe("taking the pictures", () => {
  test.skip(process.env.DASH_SHOTS !== "take", "Set DASH_SHOTS=take to take the review pictures.");
  test.beforeAll(() => mkdirSync(folder, { recursive: true }));

  for (const picture of PICTURES) {
    for (const [width, height] of picture.sizes ?? SIZES) {
      for (const set of picture.sets ?? (["light"] as const)) {
        test(`${picture.number} ${picture.id} in ${set} at ${width}`, async ({ page }) => {
          await page.setViewportSize({ width, height });
          const tidy = await picture.show(page);
          await wearValueSet(page, set);
          await shoot(page, pictureOf(picture, set, width), picture.id.endsWith("-loading"));
          if (tidy) await tidy();
        });
      }
    }
  }
});

test("T-UI-03 every one of the 22 pictures is there", () => {
  expect(PICTURES.map((picture) => picture.number)).toEqual(Array.from({ length: 22 }, (_unused, index) => index + 1));
  const wanted = PICTURES.flatMap((picture) => (picture.sizes ?? SIZES).flatMap(([width]) =>
    (picture.sets ?? (["light"] as const)).map((set) => pictureOf(picture, set, width))));
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
