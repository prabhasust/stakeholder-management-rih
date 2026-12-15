// F-023 T051 (TS-25, TS-26; FR-020, FR-022, FR-024, NFR-002): the register's table and matrix in the started web app.
import { expect, test, type Page } from "@playwright/test";
import { resetRecords, setRecordsFault } from "./framework-support";
import { openAs, packRisk, riskPack } from "./risk-support";

test.use({ viewport: { width: 1366, height: 900 } });
test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await resetRecords(request);
});

const register = (page: Page) => page.getByTestId("risk-register");
const rows = (page: Page) => page.getByTestId("risk-table").locator("tbody tr");

/** Opens the register and returns the total the list door answered with. */
async function openRegister(page: Page, address = "/risks"): Promise<number> {
  const reply = page.waitForResponse((response) => /\/api\/v1\/risks(\?|$)/.test(response.url()));
  await openAs(page, "lead", address);
  const body = await (await reply).json() as { total: number };
  await expect(rows(page).first()).toBeVisible();
  return body.total;
}

test("fr_030 someone who may create records starts a new risk from the register", async ({ page }) => {
  await openRegister(page);
  await register(page).getByRole("button", { name: "New risk" }).click();
  await expect(page.getByTestId("risk-form")).toBeVisible();
});

test("fr_030 an executive, who may not create records, is not offered a new risk", async ({ page }) => {
  await openAs(page, "execFull", "/risks");
  await expect(rows(page).first()).toBeVisible();
  await expect(register(page).getByRole("button", { name: "New risk" })).toHaveCount(0);
});

test("fr_020 the table has its columns, its count, and marks every row as a risk", async ({ page }) => {
  const total = await openRegister(page);
  await expect(register(page).getByRole("heading", { name: `Risks (${total})` })).toBeVisible();
  await expect(page.getByTestId("risk-table").locator("thead th")).toHaveText(["Title", "Rating", "Status", "Owner", "Escalation"]);
  const count = await rows(page).count();
  expect(count).toBeGreaterThan(5);
  await expect(page.getByTestId("risk-table").locator("tbody .kind-chip")).toHaveCount(count);
  await expect(page.getByTestId("risk-table").locator("tbody .icon-tile")).toHaveCount(count);
  // Escalated risks come first.
  await expect(rows(page).first()).toContainText("Escalated to");
});

test("fr_020 a filter shows as a chip, and Clear filters takes it away", async ({ page }) => {
  const total = await openRegister(page);
  await register(page).getByLabel("Status", { exact: true }).selectOption("closed");
  await expect(register(page).getByRole("button", { name: "Remove filter: Status: Closed" })).toBeVisible();
  await expect(rows(page).first()).toContainText("Closed");
  await register(page).getByRole("button", { name: "Clear filters" }).first().click();
  await expect(register(page).getByRole("heading", { name: `Risks (${total})` })).toBeVisible();
});

test("fr_020 the search looks at titles, and nothing found says so", async ({ page }) => {
  await openRegister(page);
  const title = packRisk("RSK-READY").title;
  await register(page).getByRole("searchbox", { name: "Search risk titles" }).fill(title);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText(title);
  await register(page).getByRole("searchbox", { name: "Search risk titles" }).fill("zzqq nothing like it");
  await expect(register(page).getByTestId("empty-state")).toHaveText("No risks match these filters");
  expect(page.url()).not.toContain("zzqq");
});

test("fr_024 the owner filter's button says Apply, because nothing is saved", async ({ page }) => {
  await openRegister(page);
  await register(page).getByRole("button", { name: "Filter by owner" }).click();
  const picker = page.getByTestId("owner-picker");
  await expect(picker.getByRole("button", { name: "Apply", exact: true })).toBeVisible();
  await expect(picker.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
});

test("fr_022 choosing a row opens its panel, and Escape returns to the row", async ({ page }) => {
  await openRegister(page);
  const row = rows(page).first();
  await row.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByTestId("risk-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".kind-chip")).toHaveText("Risk");
  await expect(panel.locator(".icon-tile")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Open full record" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(row).toBeFocused();
});

test("fr_024 a failed read says so and can be tried again", async ({ page, request }) => {
  await openRegister(page);
  await setRecordsFault(request, "down");
  await register(page).getByLabel("Status", { exact: true }).selectOption("all");
  await expect(register(page).getByRole("button", { name: "Try again" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("risk-table")).toHaveCount(0);
  await setRecordsFault(request, "none");
});

test("fr_024 a result that may be incomplete, and a matrix not set up, are said in words", async ({ page }) => {
  await page.route("**/api/v1/risks/settings", async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...await reply.json(), matrix: null, matrixVersion: null } });
  });
  await page.route(/\/api\/v1\/risks(\?.*)?$/, async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...await reply.json(), complete: false } });
  });
  await openRegister(page);
  await expect(register(page)).toContainText("This may not show every matching risk. Add a filter to narrow it.");
  await expect(register(page)).toContainText("The risk matrix is not set up yet. An administrator sets it.");
});

test("nfr_002 every matrix cell is reached by keyboard, and Enter opens the table for that cell", async ({ page }) => {
  await openAs(page, "lead", "/risks?view=matrix");
  const matrix = page.getByTestId("risk-matrix-view");
  await expect(matrix.getByRole("button", { name: /^Likelihood \d, consequence \d:/ })).toHaveCount(25);
  await matrix.getByRole("button", { name: /^Likelihood 1, consequence 1:/ }).focus();
  for (const key of ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp"]) await page.keyboard.press(key);
  const cell = matrix.getByRole("button", { name: /^Likelihood 4, consequence 5:/ });
  await expect(cell).toBeFocused();
  const words = (await cell.textContent())!;
  const expected = Number(/^(\d+) risk/.exec(words)?.[1] ?? 0);
  await page.keyboard.press("Enter");
  await expect(register(page).getByRole("button", { name: "Remove filter: Likelihood 4, consequence 5" })).toBeVisible();
  if (expected === 0) await expect(register(page).getByTestId("empty-state")).toBeVisible();
  else await expect(rows(page)).toHaveCount(expected);
});

test("nfr_002 the table twin shows the same 25 cells", async ({ page }) => {
  await openAs(page, "lead", "/risks?view=matrix");
  const matrix = page.getByTestId("risk-matrix-view");
  const cells = matrix.getByRole("button", { name: /^Likelihood \d, consequence \d:/ });
  await expect(cells).toHaveCount(25);
  const grid = await cells.evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")!).sort());
  await matrix.getByRole("button", { name: "Show as a table" }).click();
  const lines = matrix.getByRole("table").locator("tbody tr");
  await expect(lines).toHaveCount(25);
  const table = await lines.evaluateAll((found) => found.map((line) => {
    const [likelihood, consequence, count, band] = [...line.children].map((child) => child.textContent!);
    return `Likelihood ${likelihood}, consequence ${consequence}: ${count}, ${band}`;
  }).sort());
  expect(table).toEqual(grid);
});

test("fr_020 a cell with more risks than one page shows the first page and the rest by the pager", async ({ page }) => {
  // The pack has no cell with more than a page of risks, so each page is made one risk long for this test.
  await page.route(/\/api\/v1\/risks(\?.*)?$/, (route) => {
    const url = new URL(route.request().url());
    url.searchParams.set("pageSize", "1");
    return route.continue({ url: url.toString() });
  });
  const total = await openRegister(page);
  expect(total).toBeGreaterThan(1);
  await expect(rows(page)).toHaveCount(1);
  const first = await rows(page).first().textContent();
  await register(page).getByRole("button", { name: "Next" }).click();
  await expect(rows(page).first()).not.toHaveText(first!);
});

test("fr_030 the filters sit together in a card, as on the stakeholder list", async ({ page }) => {
  await openRegister(page);
  const card = register(page).locator(".risk-toolbar");
  await expect(card.getByRole("searchbox", { name: "Search risk titles" })).toBeVisible();
  await expect(card.getByRole("button", { name: "Filter by owner" })).toBeVisible();
  const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await expect(card).not.toHaveCSS("background-color", canvas);
  await expect(card).toHaveCSS("border-top-style", "solid");
});

test("fr_030 a sensitivity badge that wraps stays beside the row's icon, not under it", async ({ page }) => {
  await openRegister(page);
  // The badge is the only shared chip in a row's name cell; the type word has its own class.
  const marked = rows(page).filter({ has: page.locator("th .chip") });
  const count = await marked.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    const icon = (await marked.nth(index).locator(".icon-tile").boundingBox())!;
    const badge = (await marked.nth(index).locator("th .chip").boundingBox())!;
    expect(badge.x).toBeGreaterThan(icon.x + icon.width);
  }
});

test("fr_030 on a phone a sensitivity badge keeps its words on one line", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openRegister(page);
  const heights = await page.locator('[data-testid="risk-table"] th .chip').evaluateAll(
    (badges) => badges.map((badge) => badge.getBoundingClientRect().height / parseFloat(getComputedStyle(badge).lineHeight || "0")));
  expect(heights.length).toBeGreaterThan(0);
  // Under two line heights, padding included: the words did not wrap.
  expect(heights.filter((lines) => !(lines < 2))).toEqual([]);
});

test("fr_030 the escalation flag keeps its words on one line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openRegister(page);
  // The first rows are the escalated ones. One line of words is far under the height of a control.
  const flag = rows(page).first().locator("td").last().locator("> *");
  await expect(flag).toContainText("Escalated to");
  expect((await flag.boundingBox())!.height).toBeLessThan(36);
});

test("fr_020 a user sees only the risks of their own teams", async ({ page }) => {
  await openAs(page, "retailEngager", "/risks");
  await expect(rows(page).first()).toBeVisible();
  const networkOnly = riskPack().risks.find((risk) => risk.scope === "network" && risk.status === "open")!;
  await expect(page.getByTestId("risk-table")).not.toContainText(networkOnly.title);
});
