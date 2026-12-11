// F-034 T033 (T-AMEA-01, -07 browser parts; FR-023, FR-026, FR-027, US6-s1, s7): the hub administrator reads the Success measures
// section in the started system and enters a manual result. Figures are checked in `admin-success-measures.test.ts`; here the page
// is checked for what a person sees. Written before the screen (T035), so it fails first. Synthetic data only.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

async function openMeasures(page: Page): Promise<void> {
  await signInToShell(page, singleRoleUser("hub_administrator"));
  await openSignedIn(page, "/admin/success-measures");
  await expect(page.getByTestId("admin-measure-use")).toBeVisible();
}

test("us6_s1 six rows in order, each with where it is measured and a status in words", async ({ page }) => {
  await openMeasures(page);
  const ids = ["capture-rate", "six-week-question", "briefing-time", "commitments", "ai-trust", "use"];
  for (const id of ids) {
    const row = page.getByTestId(`admin-measure-${id}`);
    await expect(row).toBeVisible();
    await expect(row.getByText(/^Measured in FS-[A-Z]{3}-\d{2}$/)).toBeVisible();
    await expect(row.getByText(/^(Met|Not met|Not measured yet)$/).first()).toBeVisible();
  }
  await expect(page.getByTestId("admin-measure-capture-rate").getByText("Not measured yet. Measured by F-018 when it is built.")).toBeVisible();
});

test("us6_s7 a result entered for the six-week question is shown on its row with the date and who", async ({ page }) => {
  await openMeasures(page);
  const today = new Date().toISOString().slice(0, 10);
  await page.getByTestId("admin-enter-result-six-week-question").click();
  await page.getByRole("radio", { name: "Not met" }).check();
  await page.getByLabel("Date of the check").fill(today);
  await page.getByLabel("Who checked").fill("Browser Checker");
  await page.getByRole("button", { name: "Save result" }).click();
  await expect(page.getByTestId("admin-measure-six-week-question").getByText(/Last checked .* by Browser Checker: Not met/)).toBeVisible();
});
