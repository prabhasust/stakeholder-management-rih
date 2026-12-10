// F-026 T046 (TS-18; NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-05, FR-013): the view by keyboard alone, and its accessibility.
// - Tab reaches every filter, and the rows of the list, each with a focus that can be seen.
// - On the board, Tab reaches a card; the arrow keys move focus between cards and never move a card.
// - axe finds no WCAG 2.1 AA violation on the list, the board or the board's table.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { accountabilityKey } from "../support/accountability-doors";
import { moveTo, resetRecords, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1440, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

async function openAsEngager(page: Page, path: string): Promise<void> {
  await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
  await moveTo(page, path);
}

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings, label).toEqual([]);
}

/** Presses Tab up to `most` times and returns what each press reached, with whether its focus can be seen. */
async function walk(page: Page, most: number): Promise<Array<{ label: string; visible: boolean }>> {
  const reached: Array<{ label: string; visible: boolean }> = [];
  for (let press = 0; press < most; press += 1) {
    await page.keyboard.press("Tab");
    reached.push(await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (element === null || element === document.body) return { label: "", visible: false };
      const style = getComputedStyle(element);
      const visible = (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
      const labelled = element.id ? document.querySelector(`label[for="${element.id}"]`)?.textContent : null;
      return { label: (labelled ?? element.getAttribute("aria-label") ?? element.textContent ?? "").replace(/\s+/g, " ").trim(), visible };
    }));
  }
  return reached;
}

test("nfr_ux_05 Tab reaches every filter and the list rows, each with a visible focus", async ({ page }) => {
  await openAsEngager(page, "/accountability");
  await expect(page.getByTestId("accountability-row").first()).toBeVisible();
  await page.locator("main").click({ position: { x: 1, y: 1 } });
  const reached = await walk(page, 40);
  for (const filter of ["Owner", "Stakeholder", "Role", "Status"]) expect(reached.map((one) => one.label), filter).toContain(filter);
  // The first row that is a link: an issue row is plain text until F-022.
  const firstTitle = (await page.getByTestId("accountability-row").getByRole("link").first().textContent()) ?? "";
  expect(reached.map((one) => one.label)).toContain(firstTitle.trim());
  expect(reached.filter((one) => one.label !== "" && !one.visible)).toEqual([]);
});

test("nfr_ux_03 on the board the arrow keys move focus between cards and never move a card", async ({ page }) => {
  await openAsEngager(page, "/accountability?view=board");
  const firstCard = page.getByTestId("board-card").first();
  await firstCard.focus();
  const before = await page.getByTestId("board-column").evaluateAll((columns) => columns.map((column) => column.querySelectorAll('[data-testid="board-card"]').length));
  const startId = await firstCard.getAttribute("data-card-id");
  await page.keyboard.press("ArrowDown");
  const movedTo = await page.evaluate(() => document.activeElement?.getAttribute("data-card-id"));
  expect(movedTo).not.toBe(startId);
  await page.keyboard.press("ArrowRight");
  const after = await page.getByTestId("board-column").evaluateAll((columns) => columns.map((column) => column.querySelectorAll('[data-testid="board-card"]').length));
  expect(after).toEqual(before);
});

test("nfr_ux_01 the list, the board and the board table have no accessibility violations", async ({ page }) => {
  await openAsEngager(page, "/accountability");
  await expect(page.getByTestId("accountability-row").first()).toBeVisible();
  await expectNoViolations(page, "list");
  await moveTo(page, "/accountability?view=board");
  await expect(page.getByTestId("board-card").first()).toBeVisible();
  await expectNoViolations(page, "board");
  await moveTo(page, "/accountability?view=table&column=open");
  await expect(page.getByTestId("accountability-row").first()).toBeVisible();
  await expectNoViolations(page, "board table");
});
