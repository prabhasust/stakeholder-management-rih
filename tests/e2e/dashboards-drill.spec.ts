// F-027 T039 (T-DRILL-01 browser part; FR-007): selecting a figure opens the rows behind it, 25 a page, which add up to
// the figure. A row links to its record where the hub has a page; a commitment has none, and no person is named.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { areaCard, figuresOf, firstCounted, openDashboards, type Figure } from "./dashboards-support";

const PAGE_SIZE = 25;

/** The labels of every row of the open panel, following Next to the last page. */
async function everyRowLabel(panel: Locator): Promise<string[]> {
  const rows = panel.getByTestId("figure-row");
  const labels: string[] = [];
  for (;;) {
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeLessThanOrEqual(PAGE_SIZE);
    labels.push(...(await rows.locator("th").allTextContents()));
    const next = panel.getByRole("button", { name: "Next" });
    if ((await next.count()) === 0) return labels;
    const showing = await panel.getByTestId("list-showing").textContent();
    await next.click();
    await expect(panel.getByTestId("list-showing")).not.toHaveText(showing ?? "");
  }
}

async function openPanel(page: Page, button: Locator, figure: Figure): Promise<Locator> {
  await button.click();
  const panel = page.getByRole("dialog", { name: `${figure.label} · ${figure.count}` });
  await expect(panel).toBeVisible();
  return panel;
}

test("fr_007 a band's rows add up, link to their risks and end with the restricted note", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES");
  const { figure, button } = firstCounted(page, reply, "current-risks", "Current risks");
  const panel = await openPanel(page, button, figure);
  await expect(panel.getByRole("columnheader")).toHaveText(["Label", "Detail", "Open"]);
  await expect(panel.getByTestId("figure-row").first().getByRole("link")).toHaveAttribute("href", /^\/risks\//);
  expect(await everyRowLabel(panel)).toHaveLength(figure.count);
  await expect(panel).toContainText("Restricted records are not included in reports");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(button).toBeFocused();
});

test("fr_007 a month with more than a page of interactions pages through all of them", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES");
  const figure = figuresOf(reply, "engagement-activity").find((candidate) => candidate.count > PAGE_SIZE)!;
  expect(figure, "a month with more than one page of rows").toBeDefined();
  const button = areaCard(page, "Engagement activity").getByRole("button", { name: new RegExp(`^${figure.label}, ${figure.count} `) });
  const panel = await openPanel(page, button, figure);
  expect(await everyRowLabel(panel)).toHaveLength(figure.count);
  await panel.getByRole("button", { name: "Previous" }).click();
  await expect(panel.getByTestId("figure-row")).toHaveCount(PAGE_SIZE);
});

test("fr_007 commitment rows have no link", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES");
  const { figure, button } = firstCounted(page, reply, "outstanding-commitments", "Outstanding commitments");
  const panel = await openPanel(page, button, figure);
  await expect(panel.getByTestId("figure-row").first()).toBeVisible();
  await expect(panel.getByRole("link")).toHaveCount(0);
});

test("fr_007 an organisation's stakeholders are listed without a person's name", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES");
  const { figure, button } = firstCounted(page, reply, "key-relationships", "Key relationships");
  const panel = await openPanel(page, button, figure);
  const labels = await everyRowLabel(panel);
  expect(labels).toEqual(Array(figure.count).fill(`Stakeholder · ${figure.label}`));
});

test("fr_007 the table twin of a chart opens the same rows", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES");
  const card = areaCard(page, "Outstanding commitments");
  await card.getByRole("button", { name: "Show as table" }).click();
  await expect(card.getByRole("columnheader")).toHaveText(["State", "Commitments"]);
  const { figure, button } = firstCounted(page, reply, "outstanding-commitments", "Outstanding commitments");
  const panel = await openPanel(page, button, figure);
  await expect(panel.getByTestId("figure-row").first()).toBeVisible();
});

test("fr_003 an escalated risk's row opens the risk", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES");
  const escalated = reply.areas.find((area) => area.area === "escalated-risks")!.escalated!;
  expect(escalated.length).toBeGreaterThan(0);
  await areaCard(page, "Escalated risks").getByRole("link", { name: escalated[0].title }).first().click();
  await expect(page).toHaveURL(new RegExp(`/risks/${escalated[0].riskId}$`));
});
