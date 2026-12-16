// F-027 T039 (T-FILT-01 browser part; FR-004, FR-005): each filter changes what is asked for and the statement in words,
// "Clear filters" removes them, and a choice that matches nothing says so with one action.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { ViewerKey } from "../../data/synthetic/reports-answer-key";
import { areaCard, nextView, openDashboards, reportsKey, sumOf, figuresOf, type ViewReply } from "./dashboards-support";

const AREAS = ["Key relationships", "Current risks", "Engagement activity", "Outstanding commitments", "Escalated risks"];

interface SeedFile { records: Array<{ mockSeedForm?: Record<string, unknown> }> }
interface KeyItem {
  table?: string;
  seededBackends: Array<{ itemId: string; sysId: string }>;
  connectorTests: Array<{ testId: string; expectedByViewer: Record<string, string> }>;
}

/**
 * How many outstanding commitments with no due date the viewer is shown. A commitment with no due date is in every period
 * (F-027 data-model §2.3), and F-034's pack holds one brought over from the old system, so no period empties Outstanding
 * commitments for a viewer shown it. Counted from the pack: its undated commitments that are not done, whose report row the
 * key returns to the viewer (T-MCK-03).
 */
function undatedOutstandingShownTo(viewer: ViewerKey): number {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as SeedFile;
  const undated = new Set(seed.records.map((record) => record.mockSeedForm ?? {})
    .filter((row) => row["@srih.entitySet"] === "srih_commitments" && !row.srih_duedate && row.srih_status !== "done")
    .map((row) => String(row.srih_commitmentid)));
  const items = (JSON.parse(readFileSync("data/synthetic/answer-key/reports-answer-key.json", "utf8")) as { items: KeyItem[] }).items;
  return items.filter((item) => item.table === "Commitments"
    && item.seededBackends.some((backend) => backend.sysId === "SYS-006" && undated.has(backend.itemId))
    && item.connectorTests.some((check) => check.testId === "T-MCK-03" && check.expectedByViewer[viewer] === "returned")).length;
}

function keyCase(filterCaseId: string) {
  const found = reportsKey.filterCases.find((candidate) => candidate.filterCaseId === filterCaseId);
  if (!found) throw new Error(`The answer key has no filter case ${filterCaseId}.`);
  return found;
}

async function expectTotals(page: Page, reply: ViewReply): Promise<void> {
  await expect(page.getByTestId("kpi-strip").locator("dd").nth(2)).toHaveText(String(sumOf(figuresOf(reply, "engagement-activity"))));
}

const CHOICE_FILTERS = [
  { label: "Role", parameter: "role", id: keyCase("FC-ROLE").role! },
  { label: "Topic", parameter: "topic", id: keyCase("FC-TOPIC").topic! },
  { label: "Organisation", parameter: "organisation", id: keyCase("FC-ORG").organisation! },
];

for (const filter of CHOICE_FILTERS) {
  test(`fr_005 the ${filter.label} filter narrows the figures and says so in words`, async ({ page }) => {
    await openDashboards(page, "V4-EXEC-RES");
    const filtered = await nextView(page, () => page.getByLabel(filter.label, { exact: true }).selectOption(filter.id));
    expect(filtered.url.searchParams.get(filter.parameter)).toBe(filter.id);
    await expect(page.getByTestId("filter-statement")).toContainText(`${filter.label}: `);
    await expectTotals(page, filtered);
  });
}

test("fr_005 Clear filters goes back to the view's own start", async ({ page }) => {
  const start = await openDashboards(page, "V4-EXEC-RES");
  await nextView(page, () => page.getByLabel("Role", { exact: true }).selectOption(keyCase("FC-ROLE").role!));
  await page.getByRole("button", { name: "Clear filters" }).first().click();
  await expect(page.getByTestId("filter-statement")).toHaveText(start.filters.statement);
  await expect(page.getByLabel("Role", { exact: true })).toHaveValue("");
});

test("fr_004 an engager starts on their own records and can ask for everyone's", async ({ page }) => {
  await openDashboards(page, "V1-NET-ENG-GEN");
  const owner = page.getByRole("group", { name: "Owner" });
  await expect(owner.getByRole("button", { name: "Me" })).toHaveAttribute("aria-pressed", "true");
  const everyone = await nextView(page, () => owner.getByRole("button", { name: "Everyone" }).click());
  expect(everyone.url.searchParams.get("owner")).toBe("any");
  await expect(owner.getByRole("button", { name: "Everyone" })).toHaveAttribute("aria-pressed", "true");
  await expectTotals(page, everyone);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("fr_025 the filters are in a Filters sheet, and closing it gives the focus back", async ({ page }) => {
    await openDashboards(page, "V4-EXEC-RES");
    await expect(page.getByLabel("Period")).toHaveCount(0);
    const open = page.getByRole("button", { name: "Filters", exact: true });
    await open.click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    const filtered = await nextView(page, () => sheet.getByLabel("Role", { exact: true }).selectOption(keyCase("FC-ROLE").role!));
    expect(filtered.url.searchParams.get("role")).toBe(keyCase("FC-ROLE").role);
    await sheet.getByRole("button", { name: "Back to the dashboard" }).click();
    await expect(sheet).toHaveCount(0);
    await expect(open).toBeFocused();
    await expectTotals(page, filtered);
  });
});

test("fr_005 a named period and a custom period are asked for by their days", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  const quarter = await nextView(page, () => page.getByLabel("Period").selectOption({ label: "This quarter" }));
  expect(quarter.url.searchParams.get("from")).toMatch(/^\d{4}-(01|04|07|10)-01$/);
  await page.getByLabel("Period").selectOption({ label: "Custom" });
  await nextView(page, () => page.getByLabel("From", { exact: true }).fill("2026-01-01"));
  const custom = await nextView(page, () => page.getByLabel("To", { exact: true }).fill("2026-06-30"));
  expect(custom.url.searchParams.get("from")).toBe("2026-01-01");
  expect(custom.url.searchParams.get("to")).toBe("2026-06-30");
});

test("fr_005 a period with nothing in it says so in every area, with Clear filters", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await page.getByLabel("Period").selectOption({ label: "Custom" });
  await page.getByLabel("From", { exact: true }).fill("2020-01-01");
  const view = await nextView(page, () => page.getByLabel("To", { exact: true }).fill("2020-01-31"));
  // Only the undated commitments are in a period this old; while the viewer is shown one, that area is not empty.
  const undated = undatedOutstandingShownTo("V4-EXEC-RES");
  expect(sumOf(figuresOf(view, "outstanding-commitments"))).toBe(undated);
  for (const name of AREAS.filter((area) => undated === 0 || area !== "Outstanding commitments")) {
    await expect(areaCard(page, name).getByTestId("empty-state"), name).toHaveText("No records match these filters.");
    await expect(areaCard(page, name).getByRole("button", { name: "Clear filters" }), name).toBeVisible();
  }
  if (undated > 0) await expect(areaCard(page, "Outstanding commitments").getByTestId("empty-state")).toHaveCount(0);
  await areaCard(page, "Current risks").getByRole("button", { name: "Clear filters" }).click();
  await expect(areaCard(page, "Current risks").getByTestId("empty-state")).toHaveCount(0);
});
