// F-034 T027 (T-ASET-02, -04, -06, -07, -10 browser parts; FR-009 to FR-013, FR-024, FR-030, US3-s2, US3-s4, US3-s6 to s8): the hub
// administrator works the Settings section in the started system. Values are invented, and each run changes a setting to a value
// of its own so a repeated run still sees a change. Written before the screen (T029).
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

async function openSettings(page: Page): Promise<void> {
  await signInToShell(page, singleRoleUser("hub_administrator"));
  await openSignedIn(page, "/admin/settings");
  await expect(page.getByTestId("admin-setting-stale.days")).toBeVisible();
}

test("us3_s1 the settings are in their five groups and no access setting is shown", async ({ page }) => {
  await openSettings(page);
  for (const group of ["Review and data quality", "Notification defaults", "Success-measure targets", "Lists and AI", "Read only"]) {
    await expect(page.getByRole("heading", { name: group, level: 3 })).toBeVisible();
  }
  await expect(page.getByText("access.hiddenFields")).toHaveCount(0);
  await expect(page.getByText("identity.hubGroupRoles")).toHaveCount(0);
});

test("us3_s2 a changed stale threshold is saved and shown on the card", async ({ page }) => {
  await openSettings(page);
  const days = 100 + (Date.now() % 200);
  const stale = page.getByTestId("admin-setting-stale.days");
  await stale.getByRole("button", { name: "Change" }).click();
  await stale.getByRole("spinbutton").fill(String(days));
  await stale.getByRole("button", { name: "Save" }).click();
  await expect(stale.getByText(`${days} days`)).toBeVisible();
});

test("us3_s4 a value outside the limits is told in words", async ({ page }) => {
  await openSettings(page);
  const stale = page.getByTestId("admin-setting-stale.days");
  await stale.getByRole("button", { name: "Change" }).click();
  await stale.getByRole("spinbutton").fill("0");
  await stale.getByRole("button", { name: "Save" }).click();
  await expect(stale.getByText("Enter a whole number of days from 1 to 365.")).toBeVisible();
});

test("us3_s6 Risk escalated offers no None", async ({ page }) => {
  await openSettings(page);
  const risk = page.getByTestId("admin-setting-notification.default.riskEscalated");
  await risk.getByRole("button", { name: "Change" }).click();
  await expect(risk.getByRole("radio")).toHaveCount(5);
  await expect(risk.getByLabel("None")).toHaveCount(0);
});

test("us3_s7 sensitivity levels are read only, and the AI switch has no control and no request to its route", async ({ page }) => {
  const switchRequests: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/api/v1/ai/switch")) switchRequests.push(request.url()); });
  await openSettings(page);
  const levels = page.getByTestId("admin-setting-sensitivity.levels");
  await expect(levels.getByText("Changed only with the access settings")).toBeVisible();
  await expect(levels.getByRole("button")).toHaveCount(0);
  const ai = page.getByTestId("admin-setting-ai.enabled");
  await expect(ai.getByText("Changed only through the AI controls (F-019)")).toBeVisible();
  await expect(ai.getByRole("button")).toHaveCount(0);
  await expect(ai.getByRole("switch")).toHaveCount(0);
  expect(switchRequests).toEqual([]);
});
