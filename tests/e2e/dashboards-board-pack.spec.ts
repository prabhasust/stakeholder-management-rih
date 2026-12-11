// F-027 T047 (T-PACK-01 browser part, T-EXP-02 menu part; FR-017, FR-020, SC-007): the board pack takes one action and
// gives one file; Export is offered only to a viewer who holds the right, and the board pack only on the Board view.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openDashboards } from "./dashboards-support";

const exportButton = (page: Page) => page.getByRole("button", { name: "Export", exact: true });
const boardPackButton = (page: Page) => page.getByRole("button", { name: "Produce board pack" });

/** The names of the files the browser saves while `act` runs, with their first two bytes. */
async function saved(page: Page, act: () => Promise<unknown>) {
  const files: Array<{ name: string; start: string }> = [];
  page.on("download", async (download) => {
    files.push({ name: download.suggestedFilename(), start: readFileSync(await download.path()).subarray(0, 2).toString() });
  });
  await act();
  return files;
}

test("fr_020 one action on the Board view gives one board pack", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES", "/dashboards/board");

  const files = await saved(page, () => boardPackButton(page).click());

  await expect.poll(() => files.length).toBe(1);
  expect(files[0].name).toMatch(/^srih-board-pack-\d{4}-\d{2}-\d{2}\.pptx$/);
  // Every Office file is a zip, which starts "PK".
  expect(files[0].start).toBe("PK");
});

test("fr_017 Export offers Excel, Word and PowerPoint, each saving that file", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  const files = await saved(page, async () => {});

  for (const [choice, extension] of [["Excel", "xlsx"], ["Word", "docx"], ["PowerPoint", "pptx"]]) {
    const before = files.length;
    await exportButton(page).click();
    await page.getByRole("menuitem", { name: choice, exact: true }).click();
    await expect.poll(() => files.length).toBe(before + 1);
    expect(files.at(-1)!.name).toMatch(new RegExp(`^srih-executive-\\d{4}-\\d{2}-\\d{2}\\.${extension}$`));
  }
});

test("fr_020 the board pack is offered on the Board view only", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES");
  await expect(exportButton(page)).toBeVisible();
  await expect(boardPackButton(page)).toHaveCount(0);

  await page.getByRole("tab", { name: "Board" }).click();
  await expect(boardPackButton(page)).toBeVisible();
});

test("fr_017 an engager without the export right is offered neither", async ({ page }) => {
  await openDashboards(page, "V3-RET-ENG-GEN");
  await expect(page.getByTestId("filter-statement")).toBeVisible();
  await expect(exportButton(page)).toHaveCount(0);
  await expect(boardPackButton(page)).toHaveCount(0);
});
