// F-027 T053 (T-PV-01 and T-PV-04 browser parts; FR-021, FR-022): on the stakeholder list a user saves the filters as a
// view, reopens, renames and deletes it; the view's chart counts the rows the list shows.
import { expect, test, type Page } from "@playwright/test";
import { FIXED_VIEWERS } from "../../data/synthetic/reports-answer-key";
import { moveTo, signInAsSeeded } from "./framework-support";

const list = (page: Page) => page.getByTestId("stakeholder-list");
// F-025 (CR-F025-03 part B) put the relationship status filter in place of the record status filter, so these tests filter
// by relationship status. The signed-in engager holds the column profile, so the filter is offered.
const filter = (page: Page, name: string) => page.getByTestId("list-filters").getByLabel(`Filter by ${name}`);

async function openStakeholders(page: Page): Promise<void> {
  await signInAsSeeded(page, FIXED_VIEWERS["V1-NET-ENG-GEN"]);
  await moveTo(page, "/stakeholders");
  await list(page).getByRole("button", { name: "Table", exact: true }).click();
  await expect(list(page).locator("[data-stakeholder-id]").first()).toBeVisible();
}

async function fromViewsMenu(page: Page, item: string, role: "menuitem" | "menuitemradio" = "menuitem"): Promise<void> {
  await list(page).getByRole("button", { name: "Views", exact: true }).click();
  await page.getByRole(role, { name: item, exact: true }).click();
}

async function saveView(page: Page, name: string, chart?: string): Promise<void> {
  await fromViewsMenu(page, "Save current filters…");
  const dialog = page.getByRole("dialog", { name: "Save current filters" });
  await dialog.getByLabel("Name").fill(name);
  if (chart !== undefined) await dialog.getByLabel("Chart").selectOption({ label: chart });
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
}

async function deleteChosen(page: Page, name: string): Promise<void> {
  await fromViewsMenu(page, "Delete");
  const confirm = page.getByRole("dialog", { name: `Delete the view '${name}'?` });
  await expect(confirm).toContainText("This cannot be undone.");
  await confirm.getByRole("button", { name: "Delete" }).click();
  await expect(confirm).toHaveCount(0);
}

/** Every row of the list as it is filtered now, following Next to the last page. */
async function listRowCount(page: Page): Promise<number> {
  const rows = list(page).locator("[data-stakeholder-id]");
  const next = list(page).getByRole("button", { name: "Next", exact: true });
  let total = 0;
  for (;;) {
    await expect(rows.first()).toBeVisible();
    total += await rows.count();
    // The pager leaves the button out, or switches it off, on the last page.
    if ((await next.count()) === 0 || !(await next.isEnabled())) return total;
    const first = await rows.first().getAttribute("data-stakeholder-id");
    await next.click();
    await expect(rows.first()).not.toHaveAttribute("data-stakeholder-id", first!);
  }
}

test("fr_021 a view is saved, reopened with the same filters, renamed and deleted", async ({ page }) => {
  await openStakeholders(page);
  await filter(page, "relationship status").selectOption("cooling");
  await filter(page, "organisation").selectOption({ index: 1 });
  await filter(page, "role seen").selectOption({ index: 1 });
  const chosen = await Promise.all(["relationship status", "organisation", "role seen"].map((name) => filter(page, name).inputValue()));
  await saveView(page, "Cooling in one organisation");

  await list(page).getByRole("button", { name: "Clear filters" }).first().click();
  await expect(filter(page, "relationship status")).toHaveValue("");
  await fromViewsMenu(page, "Cooling in one organisation", "menuitemradio");
  await expect(filter(page, "relationship status")).toHaveValue(chosen[0]);
  await expect(filter(page, "organisation")).toHaveValue(chosen[1]);
  await expect(filter(page, "role seen")).toHaveValue(chosen[2]);
  await expect(page.getByText("Some saved filter values are no longer available")).toHaveCount(0);

  await fromViewsMenu(page, "Rename…");
  const rename = page.getByRole("dialog", { name: "Rename view" });
  await rename.getByLabel("Name").fill("Renamed view");
  await rename.getByRole("button", { name: "Save" }).click();
  await expect(rename).toHaveCount(0);

  await saveView(page, "Second view");
  await fromViewsMenu(page, "Rename…");
  await rename.getByLabel("Name").fill("Renamed view");
  await rename.getByRole("button", { name: "Save" }).click();
  await expect(rename).toContainText("You already have a view with this name on this list.");
  await rename.getByRole("button", { name: "Cancel" }).click();
  await deleteChosen(page, "Second view");

  await fromViewsMenu(page, "Renamed view", "menuitemradio");
  await deleteChosen(page, "Renamed view");
  await list(page).getByRole("button", { name: "Views", exact: true }).click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(0);
});

test("nfr_ux_04 the open Views menu is wholly on the screen", async ({ page }) => {
  await openStakeholders(page);
  const button = list(page).getByRole("button", { name: "Views", exact: true });
  // The button sits at the right end of the filter row, where a menu opening rightwards would be cut off.
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await button.click();
    const menu = (await page.getByRole("menu", { name: "Views" }).boundingBox())!;
    expect(menu.x, `left edge at ${width}`).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width, `right edge at ${width}`).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
  }
});

test("fr_022 the chart's total is the list's row count, every bar says its value and number, with a table", async ({ page }) => {
  await openStakeholders(page);
  await filter(page, "relationship status").selectOption("cooling");
  await saveView(page, "Chart by organisation", "Organisation");

  const chart = list(page).getByTestId("view-chart");
  await expect(chart.getByRole("heading")).toHaveText(/^Organisation — \d+ rows$/);
  const total = Number((await chart.getByRole("heading").textContent())!.match(/\d+/)![0]);
  const barCounts = await chart.getByTestId("status-row").locator("strong").allTextContents();
  const barValues = await chart.getByTestId("status-row").locator("span").first().textContent();
  expect(barValues).not.toBe("");
  expect(barCounts.reduce((sum, count) => sum + Number(count), 0)).toBe(total);

  await chart.getByRole("button", { name: "Show as table" }).click();
  await expect(chart.getByRole("columnheader")).toHaveText(["Value", "Rows"]);
  await expect(chart.locator("tbody tr")).toHaveCount(barCounts.length);

  expect(await listRowCount(page)).toBe(total);
  await deleteChosen(page, "Chart by organisation");
  await expect(chart).toHaveCount(0);
});

test("fr_022 more than 1,000 rows gives no chart", async ({ page }) => {
  await openStakeholders(page);
  // Only the chart's own reads are answered here: no filter choice asks for 100 rows of both kinds.
  await page.route(/\/api\/v1\/register\/stakeholders\?/, async (route) => {
    const asked = new URL(route.request().url()).searchParams;
    if (asked.get("pageSize") !== "100" || asked.has("kind") || asked.has("personType")) return route.continue();
    const from = Number(asked.get("cursor") ?? 0);
    const cards = Array.from({ length: 100 }, (_unused, index) => ({
      id: `row-${from + index}`, kind: "person", personStatus: "active", personType: "external", lastContact: null, primaryOwner: null,
    }));
    return route.fulfill({ json: { cards, pageSize: 100, nextCursor: String(from + 100) } });
  });
  await saveView(page, "Too many", "Status");

  await expect(list(page).getByTestId("view-chart")).toContainText("Too many rows to chart. Narrow the filters.");
  await expect(list(page).getByTestId("view-chart").getByTestId("status-row")).toHaveCount(0);
  await deleteChosen(page, "Too many");
});
