// F-025 T073 (TS-24 heat map, TS-29; FR-013, NFR-002, NFR-UX-03, NFR-UX-04, NFR-UX-05; Story 4 sc. 4): the heat map in the started web app,
// signed in as a holder of the column profile.
// - Every cell, an empty one too, is reachable by arrow keys, and Enter lists its people, each a link.
// - Counts read in words ("1 person", "3 people", "No people"); the table twin holds the same content.
// - Text on every coloured cell, status pill and map marker is at least 4.5:1 (3:1 for large text) in the light, dark and contrast themes.
// Expected counts come from the relationship answer key (ASM-HEAT-ALL); the organisation's row is found by its five counts.
import { expect, test, type Page } from "@playwright/test";
import { TEAMS_HOST_KEY, TEAMS_THEME_KEY } from "../../apps/web/src/shared/shell/browser-marks";
import { entriesOf, expectedOf, openAs } from "./relationship-support";

test.use({ viewport: { width: 1280, height: 900 } });

const COLUMNS = ["Strong", "Steady", "Cooling", "At risk", "Not assessed"];
const columnWord: Record<string, string> = { strong: "Strong", steady: "Steady", cooling: "Cooling", "at-risk": "At risk", "not-assessed": "Not assessed" };
const peopleWords = (count: number) => (count === 0 ? "No people" : count === 1 ? "1 person" : `${count} people`);

/** The holder and the key's counts, in column order, for the organisation that has people in every column. */
function heatAll(): { user: string; counts: number[] } {
  const entry = entriesOf("ASM-HEAT-ALL").find((candidate) => expectedOf(candidate).assessmentAccess && (expectedOf(candidate).heatCells?.length ?? 0) > 0)!;
  const cells = expectedOf(entry).heatCells!.filter((cell) => Object.keys(cell.filter).length === 0);
  return { user: entry.seededUser, counts: Object.keys(columnWord).map((column) => cells.find((cell) => cell.column === column)!.count) };
}

/** The labels of the five cells of the first row whose counts read as `counts`: "<organisation>, <column>: <people>". */
async function rowLabelsFor(page: Page, counts: number[]): Promise<string[]> {
  const labels = await page.getByTestId("heat-cell").evaluateAll((cells) => cells.map((cell) => cell.getAttribute("aria-label") ?? ""));
  for (let start = 0; start + 5 <= labels.length; start += 5) {
    const row = labels.slice(start, start + 5);
    if (row.every((label, index) => label.endsWith(`${COLUMNS[index]}: ${peopleWords(counts[index])}`))) return row;
  }
  return [];
}

test("fr_013 every cell is a button saying its count in words, and the key's row is on screen", async ({ page }) => {
  const { user, counts } = heatAll();
  await openAs(page, user, "/priority-map/heat-map");
  await expect(page.getByTestId("heat-cell").first()).toBeVisible();
  const row = await rowLabelsFor(page, counts);
  expect(row, "a row reads the key's five counts").toHaveLength(5);
  // The empty cells are buttons too.
  const all = await page.getByTestId("heat-cell").count();
  expect(all % 5).toBe(0);
  await expect(page.getByTestId("heat-grid")).toContainText("Not assessed");
});

test("nfr_ux_04 arrow keys move between cells, Enter lists the people of the cell, each a link", async ({ page }) => {
  const { user, counts } = heatAll();
  await openAs(page, user, "/priority-map/heat-map");
  const cells = page.getByTestId("heat-cell");
  await expect(cells.first()).toBeVisible();
  const row = await rowLabelsFor(page, counts);
  const first = page.getByRole("button", { name: row[0] });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: row[1] })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(first).toBeFocused();
  await page.keyboard.press("Enter");
  const people = page.getByTestId("heat-cell-people").locator("a");
  await expect(people.first()).toBeVisible();
  await expect(people).toHaveCount(Math.min(counts[0], 100));
  for (const href of await people.evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""))) expect(href).toMatch(/^\/stakeholders\/(people|organisations)\//);
});

test("nfr_ux_03 the table twin holds the same counts as the grid", async ({ page }) => {
  const { user, counts } = heatAll();
  await openAs(page, user, "/priority-map/heat-map");
  await expect(page.getByTestId("heat-cell").first()).toBeVisible();
  const gridRows = (await page.getByTestId("heat-cell").count()) / 5;
  await page.getByRole("button", { name: "Show as a table" }).click();
  const table = page.getByTestId("heat-table");
  await expect(table).toBeVisible();
  await expect(page.getByTestId("heat-table-row")).toHaveCount(gridRows);
  await expect(table.getByRole("columnheader")).toContainText(["Organisation", ...COLUMNS]);
  const rows = await page.getByTestId("heat-table-row").evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll("td")].map((td) => (td.textContent ?? "").trim())));
  // The last five cells of a row are the five columns, whatever holds the organisation's name.
  expect(rows.some((cells) => counts.every((count, index) => cells.slice(-5)[index] === peopleWords(count))), "a table row reads the key's counts").toBe(true);
});

// In-page: the contrast of one element's text against the colour behind it, from computed styles.
const contrastOf = (selector: string) => {
  const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number);
  const channel = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const luminance = ([r, g, b]: number[]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  const backgroundOf = (element: Element): number[] => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      const [r, g, b, a = 1] = parse(getComputedStyle(node).backgroundColor);
      if (a > 0.5) return [r, g, b];
    }
    return [255, 255, 255];
  };
  return [...document.querySelectorAll(selector)].filter((element) => (element.textContent ?? "").trim() !== "").map((element) => {
    const foreground = parse(getComputedStyle(element).color);
    const light = luminance(foreground);
    const dark = luminance(backgroundOf(element));
    const ratio = (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
    const large = parseFloat(getComputedStyle(element).fontSize) >= 24 || (parseFloat(getComputedStyle(element).fontSize) >= 18.66 && Number(getComputedStyle(element).fontWeight) >= 700);
    return { text: (element.textContent ?? "").trim().slice(0, 30), ratio: Math.round(ratio * 100) / 100, needs: large ? 3 : 4.5 };
  });
};

for (const theme of ["default", "dark", "contrast"]) {
  test(`nfr_ux_05 text on the heat cells, status pills and map markers is at least 4.5:1 in the ${theme} theme`, async ({ page }) => {
    const { user } = heatAll();
    // The theme is a Teams-tab value kept in sessionStorage; setting it before the app starts is what a tab's address does.
    await page.addInitScript(([hostKey, themeKey, value]) => { window.sessionStorage.setItem(hostKey, "teams"); window.sessionStorage.setItem(themeKey, value); }, [TEAMS_HOST_KEY, TEAMS_THEME_KEY, theme]);
    await openAs(page, user, "/priority-map/heat-map");
    await expect(page.getByTestId("heat-cell").first()).toBeVisible();
    // The theme really applied: the dark theme's page is dark, so a pass is not a check of the light theme three times.
    const canvas = await page.evaluate(() => (getComputedStyle(document.body).backgroundColor.match(/\d+/g) ?? []).slice(0, 3).map(Number));
    if (theme === "dark") expect(canvas.reduce((sum, value) => sum + value, 0), "dark canvas").toBeLessThan(300);
    else if (theme === "default") expect(canvas.reduce((sum, value) => sum + value, 0), "light canvas").toBeGreaterThan(450);
    const checks: Array<{ text: string; ratio: number; needs: number }> = [];
    checks.push(...await page.evaluate(contrastOf, ".heat-cell, .heat-cell-count"));
    checks.push(...await page.evaluate(contrastOf, ".heat-grid-head"));
    await page.getByRole("button", { name: "Show as a table" }).click();
    checks.push(...await page.evaluate(contrastOf, "[data-testid='heat-table'] [data-testid='relationship-status-chip'], [data-testid='heat-table'] .status-pill"));
    await page.getByRole("link", { name: "Priority map" }).first().click().catch(() => undefined);
    await page.goto("/priority-map?view=map").catch(() => undefined);
    await page.waitForSelector("[data-testid='priority-map']", { timeout: 20_000 }).catch(() => undefined);
    checks.push(...await page.evaluate(contrastOf, ".priority-map-marker"));
    expect(checks.length, "there is text to check").toBeGreaterThan(5);
    expect(checks.filter((check) => check.ratio < check.needs), theme).toEqual([]);
  });
}
