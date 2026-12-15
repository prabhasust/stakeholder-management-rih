// F-034 T030 (T-AUSE-01, -03, -05 browser parts; FR-019, FR-020, US5-s1 to s3, s5): the hub administrator reads the Usage section in
// the started system. Figures are the answer key's and are checked in `admin-usage.test.ts`; here the page is checked for what a
// person sees: the current week first, Previous and Next, "N of M pilot users active", the empty-week words, and no name.
// Written before the screen (T032), so it fails first. Synthetic data only.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

async function openUsage(page: Page): Promise<void> {
  await signInToShell(page, singleRoleUser("hub_administrator"));
  await openSignedIn(page, "/admin/usage");
  await expect(page.getByTestId("admin-usage-week")).toBeVisible();
}

test("us5_s1 the current week is shown first, with its tiles, and Next is off", async ({ page }) => {
  await openUsage(page);
  await expect(page.getByTestId("admin-usage-week")).toHaveText(/^Week of Monday \d{1,2} [A-Z][a-z]+ \d{4} \(Canberra time\)$/);
  await expect(page.getByTestId("admin-usage-tile-active")).toHaveText(/^\d+ of \d+$/);
  await expect(page.getByText("pilot users active")).toBeVisible();
  for (const figure of ["captures", "confirmations", "made", "accepted", "edited", "rejected"]) {
    await expect(page.getByTestId(`admin-usage-tile-${figure}`)).toHaveText(/^\d+$/);
  }
  await expect(page.getByRole("button", { name: "Next week" })).toBeDisabled();
});

test("us5_s2 Previous shows the week before, with figures, and Next comes back", async ({ page }) => {
  await openUsage(page);
  const current = await page.getByTestId("admin-usage-week").textContent();
  await page.getByRole("button", { name: "Previous week" }).click();
  await expect(page.getByTestId("admin-usage-week")).not.toHaveText(current ?? "");
  await expect(page.getByTestId("admin-usage-tile-captures")).toBeVisible();
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(page.getByTestId("admin-usage-week")).toHaveText(current ?? "");
});

test("us5_s3 a past week with a pilot user not active shows N below M and no name", async ({ page }) => {
  await openUsage(page);
  const previous = page.getByRole("button", { name: "Previous week" });
  await previous.click();
  await expect(page.getByTestId("admin-usage-tile-active")).toHaveText("6 of 8");
  await previous.click();
  await expect(page.getByTestId("admin-usage-tile-active")).toHaveText("7 of 9");
  // The page holds figures only: no link to a person or a record.
  await expect(page.getByTestId("admin-usage-week")).toBeVisible();
  await expect(page.getByTestId("admin-area").getByRole("link")).toHaveCount(0);
});

test("us5_s5 a week with no data shows 0 and the empty-week words", async ({ page }) => {
  await openUsage(page);
  for (let step = 0; step < 6; step += 1) await page.getByRole("button", { name: "Previous week" }).click();
  await expect(page.getByText("No activity recorded for this week.")).toBeVisible();
  await expect(page.getByTestId("admin-usage-tile-captures")).toHaveText("0");
});
