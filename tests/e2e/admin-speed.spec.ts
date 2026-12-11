// F-034 T039 (T-ASPD-01; NFR-PERF-02): each administration screen shows its content within 3 seconds, five loads each.
// The 95% run over many loads is deferred (WVR-PERF-01). A planted-delay case holds one page's reply past 3 seconds and
// asserts that the same check reports it over budget, so the check is known to be able to fail.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";
import { SPEED_ADDRESSES, type AdminRole } from "./admin-screen-states";

test.use({ viewport: { width: 1440, height: 900 } });

const BUDGET_MILLISECONDS = 3000;
const LOADS = 5;
const READY: Record<string, string> = {
  "/admin/reference-lists": "reference-value-row",
  "/admin/settings": "admin-setting-stale.days",
  "/admin/usage": "admin-usage-tile-active",
  "/admin/success-measures": "admin-measure-use",
  "/access-report": "access-report",
};

/** Milliseconds from asking for the address to its first content being shown. */
async function loadTime(page: Page, address: string): Promise<number> {
  const started = Date.now();
  await page.goto(address);
  await expect(page.getByTestId(READY[address]!).first()).toBeVisible({ timeout: 15_000 });
  return Date.now() - started;
}

const overBudget = (milliseconds: number): boolean => milliseconds > BUDGET_MILLISECONDS;

async function signIn(page: Page, role: AdminRole): Promise<void> {
  await signInToShell(page, singleRoleUser(role));
  await openSignedIn(page, "/");
}

for (const { role, address } of SPEED_ADDRESSES) {
  test(`t_aspd_01 ${address} shows its content in under 3 seconds, ${LOADS} loads`, async ({ page }) => {
    await signIn(page, role);
    const times: number[] = [];
    for (let load = 0; load < LOADS; load += 1) times.push(await loadTime(page, address));
    expect(times.filter(overBudget), `load times in ms: ${times.join(", ")}`).toEqual([]);
  });
}

test("t_aspd_01 planted delay: a reply held past 3 seconds is reported over budget by the same check", async ({ page }) => {
  await signIn(page, "hub_administrator");
  await page.route("**/api/v1/admin/usage*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET_MILLISECONDS + 500));
    await route.continue();
  });
  const milliseconds = await loadTime(page, "/admin/usage");
  expect(overBudget(milliseconds), `took ${milliseconds} ms`).toBe(true);
});
