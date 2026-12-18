// F-027 T039 (T-VIEW-01, T-VIEW-02 navigation part, T-NA-01; FR-001, FR-003, FR-008, FR-009, FR-048, FR-049): each viewer
// sees only their own views, the page says what it is made of, and only the six business roles see Dashboards in the menu.
import { expect, test } from "@playwright/test";
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import { moveTo, signInAsSeeded } from "./framework-support";
import { areaCard, figuresOf, nextView, openDashboards, signInWhoever, sumOf, viewsOf } from "./dashboards-support";

const TAB_NAMES = { executive: "Executive", board: "Board", engager: "Engager" } as const;
const BUSINESS_VIEWERS: ViewerKey[] = ["V1-NET-ENG-GEN", "V2-NET-ENG-RES", "V3-RET-ENG-GEN", "V4-EXEC-RES", "V5-EXEC-GEN", "V6-SEL-RES"];
const OTHER_VIEWERS: ViewerKey[] = ["V7-BOARD", "V8-ADMIN", "V9-COMPLIANCE", "V10-SUPPORT"];

for (const viewer of BUSINESS_VIEWERS) {
  test(`fr_001 ${viewer} lands on their view and sees only their tabs`, async ({ page }) => {
    const views = viewsOf(viewer);
    expect(views.length).toBeGreaterThan(0);
    const reply = await openDashboards(page, viewer);
    expect(reply.view).toBe(views[0]);
    await expect(page.getByTestId("page-title")).toHaveText("Dashboards");
    await expect(page.getByRole("tab")).toHaveText(views.map((view) => TAB_NAMES[view]));
    await expect(page.getByTestId("nav-item-dashboards")).toBeVisible();
  });
}

test("fr_008 fr_048 fr_049 the page says its data is simulated, when it was refreshed and what is left out", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await expect(page.getByTestId("simulated-data-marker")).toBeVisible();
  await expect(page.getByTestId("refresh-line")).toHaveText(/^Figures last refreshed \d{1,2} \w+ \d{4}, \d{1,2}:\d\d (am|pm)$/);
  await expect(page.getByText("Restricted records are not included in reports")).toBeVisible();
});

test("fr_003 the headline counts are the totals of their areas", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES");
  const organisations = new Set(figuresOf(reply, "key-relationships").map((figure) => figure.figureId.split(":")[1]));
  const strip = page.getByTestId("kpi-strip");
  await expect(strip.locator("dt")).toHaveText(["Organisations engaged", "Open risks", "Confirmed interactions", "Outstanding commitments"]);
  await expect(strip.locator("dd")).toHaveText([
    String(organisations.size), String(sumOf(figuresOf(reply, "current-risks"))),
    String(sumOf(figuresOf(reply, "engagement-activity"))), String(sumOf(figuresOf(reply, "outstanding-commitments"))),
  ]);
});

test("fr_001 the arrow keys move along the tabs and Enter opens one", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await page.getByRole("tab", { name: "Executive" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Board" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Executive" })).toHaveAttribute("aria-selected", "true");
  const board = await nextView(page, () => page.keyboard.press("Enter"));
  expect(board.view).toBe("board");
  await expect(page.getByRole("tab", { name: "Board" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "Board" })).toBeFocused();
});

test("fr_001 the address of a view opens that view", async ({ page }) => {
  const reply = await openDashboards(page, "V4-EXEC-RES", "/dashboards/board");
  expect(reply.view).toBe("board");
  await expect(page.getByRole("tab", { name: "Board" })).toHaveAttribute("aria-selected", "true");
});

test("fr_001 an engager at the board's address is told they have no access", async ({ page }) => {
  await signInAsSeeded(page, FIXED_VIEWERS["V1-NET-ENG-GEN"]);
  await moveTo(page, "/dashboards/board");
  await expect(page.getByRole("alert")).toHaveText("You do not have access to this.");
  await expect(page.getByRole("tab")).toHaveCount(0);
});

test("fr_009 no needs-attention area is drawn on any view", async ({ page }) => {
  await openDashboards(page, "V6-SEL-RES");
  for (const view of viewsOf("V6-SEL-RES")) {
    await page.getByRole("tab", { name: TAB_NAMES[view] }).click();
    await expect(areaCard(page, "Key relationships")).toBeVisible();
    await expect(page.getByText(/needs attention/i)).toHaveCount(0);
  }
});

for (const viewer of OTHER_VIEWERS) {
  test(`fr_002 ${viewer} sees no Dashboards item`, async ({ page }) => {
    await signInWhoever(page, viewer);
    await expect(page.getByTestId("nav-item-dashboards")).toHaveCount(0);
  });
}
