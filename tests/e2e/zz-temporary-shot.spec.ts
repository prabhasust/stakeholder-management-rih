import { test } from "@playwright/test";
import { openDashboards } from "./dashboards-support";

test("temporary screenshot of the export menu", async ({ page }) => {
  await openDashboards(page, "V4-EXEC-RES", "/dashboards/board");
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await page.screenshot({ path: `.sim-output/export-menu-${width}.png` });
    await page.keyboard.press("Escape");
  }
});
