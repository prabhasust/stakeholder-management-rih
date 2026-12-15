// F-025 T087 (TS-30; FR-024, SC-010): the review pictures for the G5 pack. Each F-025 screen in the light set, the map and the heat map
// also in dark and contrast, and each state of contracts/relationship-screens-ui.md UI-05, at 1440 by 900 and 390 by 844.
// Run with RELATIONSHIP_SHOTS=take; without it every test here is skipped, so a normal run writes nothing. Synthetic data only.
// States the backend would have to be broken to show (empty, cut, settings missing, refused, busy) are made by changing the reply
// in the browser, as the other F-025 specs do; the backend's own answers are tested at its doors.
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { TEAMS_HOST_KEY, TEAMS_THEME_KEY } from "../../apps/web/src/shared/shell/browser-marks";
import { moveTo } from "./framework-support";
import { entriesOf, expectedOf, holders, nonHolders, openAs, pageOfCase, recorderOf } from "./relationship-support";

const folder = "specs/025-priority-relationship-status-and/evidence/screenshots";
const SIZES = [[1440, 900], [390, 844]] as const;

test.skip(process.env.RELATIONSHIP_SHOTS !== "take", "Set RELATIONSHIP_SHOTS=take to take the review pictures.");
test.describe.configure({ mode: "serial" });

async function shoot(page: Page, name: string, set: string): Promise<void> {
  mkdirSync(folder, { recursive: true });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(600);
  await page.mouse.move(0, 0);
  // A phone shows little above the fold, so its pictures take the whole page; a dialog is shot as seen.
  const wholePage = page.viewportSize()!.width < 768 && (await page.getByRole("dialog").count()) === 0;
  await page.screenshot({ path: `${folder}/${name}-${set}-${page.viewportSize()!.width}.png`, animations: "disabled", fullPage: wholePage });
}

/** Changes one read of the backend before the page sees it: the real reply with `change` applied, or a problem status. */
async function changeReply(page: Page, urlPart: string, change: ((body: Record<string, unknown>) => void) | number): Promise<void> {
  await page.route(`**/api/v1/relationships/${urlPart}*`, async (route) => {
    if (typeof change === "number") { await route.fulfill({ status: change, contentType: "application/problem+json", headers: { "retry-after": "5" }, body: JSON.stringify({ type: change === 429 ? "urn:srih:problem:throttled" : "urn:srih:problem:unavailable", title: "Problem", status: change }) }); return; }
    const real = await route.fetch().catch(() => undefined);
    if (real === undefined) return;
    const body = await real.json() as Record<string, unknown>;
    change(body);
    await route.fulfill({ response: real, json: body });
  });
}

const holder = () => holders()[0];
const owner = () => recorderOf("ASM-OWN-PRIMARY");

for (const [width, height] of SIZES) {
  test.describe(`${width} by ${height}`, () => {
    test.use({ viewport: { width, height } });

    test("priority list: loaded, filtered, empty, cut, settings missing, error, no access", async ({ page }) => {
      await openAs(page, holder(), "/priority-map");
      await expect(page.getByTestId("priority-list")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "priority-list-loaded", "light");
      await moveTo(page, "/priority-map?power=5&interest=5");
      await page.reload();
      await expect(page.getByTestId("priority-filters")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "priority-list-filtered", "light");
      for (const [name, change] of [
        ["empty", (body: Record<string, unknown>) => { body.rows = []; body.total = 0; delete body.nextCursor; }],
        ["cut", (body: Record<string, unknown>) => { body.complete = false; }],
        ["settings-missing", (body: Record<string, unknown>) => { body.settingsReady = false; body.rows = []; }],
      ] as const) {
        await page.unrouteAll({ behavior: "ignoreErrors" });
        await changeReply(page, "priority", change);
        await moveTo(page, "/priority-map");
        await page.reload();
        await expect(page.getByRole("main")).toBeVisible();
        await shoot(page, `priority-list-${name}`, "light");
      }
      await page.unrouteAll({ behavior: "ignoreErrors" });
      await changeReply(page, "priority", 503);
      await page.reload();
      await expect(page.getByRole("main")).toBeVisible();
      await shoot(page, "priority-list-error", "light");
    });

    test("priority list and map with no access", async ({ page }) => {
      await openAs(page, nonHolders()[0], "/priority-map");
      await expect(page.getByTestId("relationship-masked")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "priority-list-no-access", "light");
      await moveTo(page, "/priority-map?view=map");
      await expect(page.getByTestId("relationship-masked")).toBeVisible();
      await shoot(page, "priority-map-no-access", "light");
    });

    for (const set of ["light", "dark", "contrast"]) {
      test(`priority map, heat map: loaded, opened, table twin (${set})`, async ({ page }) => {
        await page.addInitScript(([hostKey, themeKey, value]) => {
          if (value !== "light") { window.sessionStorage.setItem(hostKey, "teams"); window.sessionStorage.setItem(themeKey, value === "dark" ? "dark" : "contrast"); }
        }, [TEAMS_HOST_KEY, TEAMS_THEME_KEY, set]);
        await openAs(page, holder(), "/priority-map?view=map");
        await expect(page.getByRole("main")).toContainText(/Priority map \(\d+\)/, { timeout: 30_000 });
        await shoot(page, "priority-map-loaded", set);
        const shared = page.getByRole("button", { name: /^\d+ stakeholders at power/ }).first();
        if (await shared.count() > 0) { await shared.click(); await shoot(page, "priority-map-point-opened", set); }
        const toTable = page.getByRole("button", { name: "Show as a table" });
        if (await toTable.count() > 0) await toTable.click();
        await shoot(page, "priority-map-table", set);
        await moveTo(page, "/priority-map/heat-map");
        await expect(page.getByTestId("heat-map")).toBeVisible({ timeout: 30_000 });
        await shoot(page, "heat-map-loaded", set);
        const cell = page.getByTestId("heat-cell").filter({ hasText: /people|person/ }).first();
        if (await cell.count() > 0 && !(await page.getByTestId("heat-table").count())) { await cell.click(); await shoot(page, "heat-map-cell-opened", set); }
        const heatTable = page.getByRole("button", { name: "Show as a table" });
        if (await heatTable.count() > 0) await heatTable.click();
        await shoot(page, "heat-map-table", set);
      });
    }

    test("needs attention: holder, non-holder, empty, settings missing, error; Home row", async ({ page }) => {
      await openAs(page, holder(), "/priority-map/needs-attention");
      await expect(page.getByTestId("needs-attention")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "needs-attention-holder", "light");
      await moveTo(page, "/");
      await expect(page.getByRole("heading", { name: "Needs your attention" })).toBeVisible({ timeout: 30_000 });
      await shoot(page, "home-row-items", "light");
      for (const [name, change] of [
        ["empty", (body: Record<string, unknown>) => { body.items = []; body.total = 0; }],
        ["settings-missing", (body: Record<string, unknown>) => { body.settingsReady = false; body.items = []; }],
      ] as const) {
        await page.unrouteAll({ behavior: "ignoreErrors" });
        await changeReply(page, "needs-attention", change);
        await moveTo(page, "/priority-map/needs-attention");
        await page.reload();
        await expect(page.getByRole("main")).toBeVisible();
        await shoot(page, `needs-attention-${name}`, "light");
        if (name === "empty") { await moveTo(page, "/"); await page.reload(); await expect(page.getByRole("heading", { name: "Needs your attention" })).toBeVisible({ timeout: 30_000 }); await shoot(page, "home-row-empty", "light"); }
      }
      await page.unrouteAll({ behavior: "ignoreErrors" });
      await changeReply(page, "needs-attention", 503);
      await moveTo(page, "/priority-map/needs-attention");
      await page.reload();
      await expect(page.getByRole("main")).toBeVisible();
      await shoot(page, "needs-attention-error", "light");
    });

    test("needs attention for a non-holder", async ({ page }) => {
      await openAs(page, nonHolders()[0], "/priority-map/needs-attention");
      await expect(page.getByTestId("needs-attention")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "needs-attention-non-holder", "light");
    });

    test("person and organisation pages: assessed, not assessed, masked, one point, error", async ({ page }) => {
      await openAs(page, owner(), pageOfCase("ASM-OWN-PRIMARY"));
      await expect(page.getByTestId("latest-assessment")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "person-assessed", "light");
      const cooling = entriesOf("ASM-COOLING").find((entry) => expectedOf(entry).assessmentAccess && expectedOf(entry).historyIds.length > 1);
      if (cooling) { await moveTo(page, pageOfCase("ASM-COOLING")); await expect(page.getByTestId("relationship-trend-points")).toBeVisible({ timeout: 30_000 }); await shoot(page, "person-trend", "light"); }
      await moveTo(page, pageOfCase("ASM-HEAT-ALL"));
      await expect(page.getByTestId("organisation-relationship-status")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "organisation-assessed", "light");
      await page.unrouteAll({ behavior: "ignoreErrors" });
      await changeReply(page, "people", 503);
      await moveTo(page, pageOfCase("ASM-OWN-PRIMARY"));
      await page.reload();
      await expect(page.getByRole("main")).toBeVisible();
      await shoot(page, "person-error", "light");
      await page.unrouteAll({ behavior: "ignoreErrors" });
      await changeReply(page, "people", (body) => { body.latest = null; body.history = []; body.trend = []; body.relationshipStatus = "not-assessed"; });
      await page.reload();
      await expect(page.getByTestId("latest-assessment")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "person-not-assessed", "light");
    });

    test("person and organisation pages masked, stakeholder list for a non-holder", async ({ page }) => {
      await openAs(page, nonHolders()[0], pageOfCase("ASM-OWN-NOPROFILE"));
      await expect(page.getByTestId("latest-assessment")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "person-masked", "light");
      await moveTo(page, "/stakeholders");
      await expect(page.getByTestId("relationship-status-chip").first()).toBeVisible({ timeout: 30_000 });
      await shoot(page, "stakeholder-list-non-holder", "light");
    });

    test("stakeholder list for a holder", async ({ page }) => {
      await openAs(page, holder(), "/stakeholders");
      await expect(page.getByRole("combobox", { name: /relationship status/i })).toBeVisible({ timeout: 30_000 });
      await shoot(page, "stakeholder-list-holder", "light");
    });

    test("assessment form: empty, field errors, refused, busy", async ({ page }) => {
      await openAs(page, owner(), pageOfCase("ASM-OWN-PRIMARY"));
      await page.getByRole("button", { name: "Record an assessment" }).click();
      await expect(page.getByTestId("assessment-form")).toBeVisible({ timeout: 30_000 });
      await shoot(page, "form-empty", "light");
      await page.getByTestId("assessment-form").getByRole("button", { name: "Save assessment" }).click();
      await shoot(page, "form-field-errors", "light");
      await page.getByTestId("assessment-form").getByTestId("field-relationshipStatus").getByLabel("Cooling").check();
      for (const field of ["power", "proximity", "interest", "urgency"]) await page.getByTestId("assessment-form").getByTestId(`field-${field}`).getByLabel("3", { exact: true }).check();
      await page.route("**/api/v1/relationships/people/*/assessments", (route) => route.fulfill({ status: 403, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:assessment_not_allowed", title: "Refused", status: 403 }) }));
      await page.getByTestId("assessment-form").getByRole("button", { name: "Save assessment" }).click();
      await shoot(page, "form-refused", "light");
      await page.unrouteAll({ behavior: "ignoreErrors" });
      await page.route("**/api/v1/relationships/people/*/assessments", (route) => route.fulfill({ status: 429, contentType: "application/problem+json", headers: { "retry-after": "5" }, body: JSON.stringify({ type: "urn:srih:problem:throttled", title: "Busy", status: 429 }) }));
      await page.getByTestId("assessment-form").getByRole("button", { name: "Save assessment" }).click();
      await shoot(page, "form-busy", "light");
    });
  });
}
