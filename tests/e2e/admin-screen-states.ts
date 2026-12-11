// F-034 T039 (DEC-F034-19, constitution P21): the one list of the administration screens and their named states
// (`specs/034-administration/contracts/admin-area-ui.md`; the table of T039). The accessibility, speed and picture specs
// and `design-screens.ts` read it, so a state added here is scanned, timed and pictured with no other change.
// Each `open` runs after sign-in. A state the pack cannot give is made by holding or replacing one reply in the browser,
// as `design-screen-states.ts` does; the screen itself is always the app's own. Test material only; invented words.
import { expect, type Page, type Route } from "@playwright/test";
import { weekStartOf } from "../../packages/canonical-model/weeks";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { adminKey } from "../support/admin-doors";
import { seedTable, userMayOpen } from "../support/register-doors";
import { moveTo } from "./framework-support";

/** The seeded user who signs in for a state: the one it names, or the first who holds only its role. */
export function userOfState(state: AdminState): string {
  if (state.user !== undefined) return state.user();
  const found = seededUsers().find((user) => user.roles.length === 1 && user.roles[0] === state.role);
  if (!found) throw new Error(`No seeded user holds only the role ${state.role}.`);
  return found.hubUserId;
}

interface KeyCarrier { list: string; valueId: string; carriedBy: string[] }
/** An engager who may open the issue that carries the retired category (answer key `retiredCarriers`), and that issue's id. */
function retiredCategoryIssue(): { viewer: string; issueId: string } {
  const carrier = (adminKey().retiredCarriers as KeyCarrier[]).find((entry) => entry.list === "category")!;
  const issue = seedTable("srih_issues").find((row) => row.record.itemId === carrier.carriedBy[0])!;
  const viewer = seededUsers().find((user) => user.roles.includes("engager") && userMayOpen(user.hubUserId, issue))!;
  return { viewer: viewer.hubUserId, issueId: issue.id };
}

export type AdminRole = "hub_administrator" | "compliance_reviewer" | "engager";

export interface AdminState {
  /** File-name safe and unique: names the picture. */
  id: string;
  /** The row of T039's screen table (1 to 6 are the area and the report; 7 is the shell menu). */
  row: number;
  state: string;
  role: AdminRole;
  /** Gets the page to the state, after sign-in. */
  open: (page: Page) => Promise<void>;
  /** The state is a wait: its loading bars never go. Pictured, but not in `design-screens.ts`. */
  loading?: boolean;
  /** A seeded user id, when the state needs a particular person (one who may open a given record) and not any holder of the role. */
  user?: () => string;
  /** A dialog covers the header's user menu, so a spec that chooses from it holds the choice before the screen opens. */
  menuCovered?: boolean;
  /** The address a speed check loads for this screen (rows 1 to 5 only). */
  address?: string;
}

const problem = (status: number, type: string, field?: string) => (route: Route) => route.fulfill({
  status, contentType: "application/problem+json",
  json: { type: `urn:srih:problem:${type}`, title: "Refused for the picture list", status, ...(field === undefined ? {} : { field }) },
});
/** Holds the reply for ever, so the screen stays in its loading state. */
const hold = (route: Route) => { void route; };

const REFERENCE_READ = "**/api/v1/register/reference-values/**";
const SETTINGS_READ = "**/api/v1/admin/settings";
const USAGE_READ = "**/api/v1/admin/usage*";
const MEASURES_READ = "**/api/v1/admin/success-measures";
const REPORT_READ = "**/bff/v1/security/access-report*";

const getOnly = (page: Page, address: string, handler: (route: Route) => unknown) =>
  page.route(address, (route) => (route.request().method() === "GET" ? handler(route) : route.fallback()));
const sendOnly = (page: Page, address: string, method: string, handler: (route: Route) => unknown) =>
  page.route(address, (route) => (route.request().method() === method ? handler(route) : route.fallback()));

async function openArea(page: Page, section: string, ready: string): Promise<void> {
  await moveTo(page, `/admin/${section}`);
  await expect(page.getByTestId(ready)).toBeVisible();
}

const openReferenceLists = (page: Page) => openArea(page, "reference-lists", "reference-lists-section");
const pickList = (page: Page, name: string) => page.getByRole("group", { name: "Reference list" }).getByRole("button", { name, exact: true }).click();

async function openAddForm(page: Page): Promise<void> {
  await openReferenceLists(page);
  await pickList(page, "Topic");
  await page.getByRole("button", { name: "Add value" }).click();
  await expect(page.getByTestId("reference-value-form")).toBeVisible();
}

const openSettings = async (page: Page) => { await openArea(page, "settings", "admin-settings-section"); await expect(page.getByTestId("admin-setting-stale.days")).toBeVisible(); };

async function openMeasures(page: Page): Promise<void> {
  await openArea(page, "success-measures", "admin-measures-section");
  await expect(page.getByTestId("admin-measure-use")).toBeVisible();
}

const MINUTE = 60_000;
/** A datetime-local value from an offset from 00:00 UTC on the run week's Monday (the access-report spec's way). */
function localInput(offsetMinutes: number): string {
  const instant = new Date(Date.parse(`${weekStartOf(new Date())}T00:00:00Z`) + offsetMinutes * MINUTE);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}T${pad(instant.getHours())}:${pad(instant.getMinutes())}`;
}

const openReport = async (page: Page) => { await moveTo(page, "/access-report"); await expect(page.getByTestId("access-report")).toBeVisible(); };
async function showPeriod(page: Page, from: number, to: number): Promise<void> {
  await page.getByTestId("access-report-from").fill(localInput(from));
  await page.getByTestId("access-report-to").fill(localInput(to));
  await page.getByRole("button", { name: "Show report" }).click();
}

const HUB: AdminRole = "hub_administrator";
/** How long a picture state waits for a slow list read before it fails: a wait for the state, not a speed budget. */
const PICTURE_WAIT_MILLISECONDS = 30_000;

/** A state that clicks low on the page leaves it scrolled: back to the top, where the SIMULATED DATA tag is (as the risk dialogs do). */
const fromTheTop = (state: AdminState): AdminState => ({
  ...state,
  menuCovered: state.menuCovered ?? DIALOG_STATES.includes(state.id),
  open: async (page) => { await state.open(page); await page.evaluate(() => window.scrollTo(0, 0)); },
});
/** The states that leave a form dialog open. */
const DIALOG_STATES = ["admin-reference-field-refusal", "admin-reference-save-failed", "admin-measures-result-refusal"];

export const ADMIN_STATES: readonly AdminState[] = ([
  // 1. Reference lists
  { id: "admin-reference-loading", row: 1, state: "loading", role: HUB, loading: true, address: "/admin/reference-lists",
    open: async (page) => { await getOnly(page, REFERENCE_READ, hold); await moveTo(page, "/admin/reference-lists"); await expect(page.getByTestId("admin-area")).toBeVisible(); } },
  { id: "admin-reference-empty", row: 1, state: "empty list", role: HUB, address: "/admin/reference-lists",
    open: async (page) => { await getOnly(page, REFERENCE_READ, (route) => route.fulfill({ json: { values: [] } })); await openReferenceLists(page); } },
  { id: "admin-reference-read-error", row: 1, state: "read error", role: HUB, address: "/admin/reference-lists",
    open: async (page) => { await getOnly(page, REFERENCE_READ, problem(503, "unavailable")); await moveTo(page, "/admin/reference-lists"); await expect(page.getByTestId("admin-area")).toBeVisible(); await expect(page.getByRole("alert")).toBeVisible(); } },
  { id: "admin-reference-retired", row: 1, state: "list with a retired value", role: HUB, address: "/admin/reference-lists",
    open: async (page) => { await openReferenceLists(page); await pickList(page, "Role"); await expect(page.getByTestId("reference-value-row").filter({ hasText: "Retired" }).first()).toBeVisible(); } },
  { id: "admin-reference-status-scale", row: 1, state: "Status scale", role: HUB, address: "/admin/reference-lists",
    // The rows are waited for first: "Add value" is also absent while the list loads, so the check alone pictured loading.
    open: async (page) => {
      await openReferenceLists(page);
      await pickList(page, "Status scale");
      await expect(page.getByTestId("reference-value-row").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Add value" })).toHaveCount(0);
    } },
  { id: "admin-reference-field-refusal", row: 1, state: "form with a field refusal", role: HUB, address: "/admin/reference-lists",
    open: async (page) => {
      await openAddForm(page);
      await sendOnly(page, "**/api/v1/register/reference-values/topic", "POST", problem(400, "bad_request", "name"));
      await page.getByTestId("reference-value-form").getByLabel(/^Name/).fill("A name for the picture");
      await page.getByTestId("reference-value-form").getByRole("button", { name: "Save" }).click();
      await expect(page.getByTestId("reference-value-form").getByTestId("field-error")).toBeVisible();
    } },
  { id: "admin-reference-save-failed", row: 1, state: "save failed with the input kept", role: HUB, address: "/admin/reference-lists",
    open: async (page) => {
      await openAddForm(page);
      await sendOnly(page, "**/api/v1/register/reference-values/topic", "POST", problem(503, "unavailable"));
      await page.getByTestId("reference-value-form").getByLabel(/^Name/).fill("A name for the picture");
      await page.getByTestId("reference-value-form").getByRole("button", { name: "Save" }).click();
      await expect(page.getByTestId("reference-problem")).toBeVisible();
    } },
  // 2. Settings
  { id: "admin-settings-loading", row: 2, state: "loading", role: HUB, loading: true, address: "/admin/settings",
    open: async (page) => { await getOnly(page, SETTINGS_READ, hold); await moveTo(page, "/admin/settings"); await expect(page.getByTestId("admin-area")).toBeVisible(); } },
  { id: "admin-settings-read-error", row: 2, state: "read error", role: HUB, address: "/admin/settings",
    open: async (page) => { await getOnly(page, SETTINGS_READ, problem(503, "unavailable")); await moveTo(page, "/admin/settings"); await expect(page.getByTestId("admin-area")).toBeVisible(); await expect(page.getByRole("alert")).toBeVisible(); } },
  { id: "admin-settings-all-cards", row: 2, state: "all cards, the read-only AI switch included", role: HUB, address: "/admin/settings",
    open: async (page) => { await openSettings(page); await expect(page.getByTestId("admin-setting-ai.enabled")).toBeVisible(); } },
  { id: "admin-settings-cannot-be-read", row: 2, state: "a cannot-be-read setting", role: HUB, address: "/admin/settings",
    open: async (page) => {
      await getOnly(page, SETTINGS_READ, async (route) => {
        try {
          const reply = await route.fetch();
          const body = await reply.json() as { settings: Array<Record<string, unknown>> };
          const stale = body.settings.find((setting) => setting.key === "stale.days");
          if (stale) { stale.state = "cannot-be-read"; delete stale.value; }
          await route.fulfill({ status: reply.status(), json: body });
        } catch {
          // The visit ended while the reply was being read (the next screen dropped the route): nothing is left to answer.
        }
      });
      await openSettings(page);
      await expect(page.getByTestId("admin-setting-stale.days")).toContainText("cannot be read");
    } },
  { id: "admin-settings-refused-value", row: 2, state: "editor with a refused value", role: HUB, address: "/admin/settings",
    open: async (page) => {
      await openSettings(page);
      const stale = page.getByTestId("admin-setting-stale.days");
      await stale.getByRole("button", { name: "Change" }).click();
      await stale.getByRole("spinbutton").fill("0");
      await stale.getByRole("button", { name: "Save" }).click();
      await expect(stale.getByText("Enter a whole number of days from 1 to 365.")).toBeVisible();
    } },
  { id: "admin-settings-save-failed", row: 2, state: "save failed", role: HUB, address: "/admin/settings",
    open: async (page) => {
      await openSettings(page);
      await sendOnly(page, "**/api/v1/admin/settings/**", "PUT", problem(503, "unavailable"));
      const stale = page.getByTestId("admin-setting-stale.days");
      await stale.getByRole("button", { name: "Change" }).click();
      await stale.getByRole("spinbutton").fill("61");
      await stale.getByRole("button", { name: "Save" }).click();
      await expect(stale.getByText(/not saved|could not save|not available/i)).toBeVisible();
    } },
  // 3. Usage
  { id: "admin-usage-loading", row: 3, state: "loading", role: HUB, loading: true, address: "/admin/usage",
    open: async (page) => { await getOnly(page, USAGE_READ, hold); await moveTo(page, "/admin/usage"); await expect(page.getByTestId("admin-area")).toBeVisible(); } },
  { id: "admin-usage-read-error", row: 3, state: "read error", role: HUB, address: "/admin/usage",
    open: async (page) => { await getOnly(page, USAGE_READ, problem(503, "unavailable")); await moveTo(page, "/admin/usage"); await expect(page.getByTestId("admin-area")).toBeVisible(); await expect(page.getByRole("alert")).toBeVisible(); } },
  { id: "admin-usage-activity", row: 3, state: "week with activity", role: HUB, address: "/admin/usage",
    open: async (page) => { await openArea(page, "usage", "admin-usage-week"); await page.getByRole("button", { name: "Previous week" }).click(); await expect(page.getByTestId("admin-usage-tile-active")).toHaveText("6 of 8"); } },
  { id: "admin-usage-empty-week", row: 3, state: "empty week", role: HUB, address: "/admin/usage",
    open: async (page) => {
      await openArea(page, "usage", "admin-usage-week");
      for (let step = 0; step < 6; step += 1) await page.getByRole("button", { name: "Previous week" }).click();
      await expect(page.getByText("No activity recorded for this week.")).toBeVisible();
    } },
  // 4. Success measures
  { id: "admin-measures-loading", row: 4, state: "loading", role: HUB, loading: true, address: "/admin/success-measures",
    open: async (page) => { await getOnly(page, MEASURES_READ, hold); await moveTo(page, "/admin/success-measures"); await expect(page.getByTestId("admin-area")).toBeVisible(); } },
  { id: "admin-measures-read-error", row: 4, state: "read error", role: HUB, address: "/admin/success-measures",
    open: async (page) => { await getOnly(page, MEASURES_READ, problem(503, "unavailable")); await moveTo(page, "/admin/success-measures"); await expect(page.getByTestId("admin-area")).toBeVisible(); await expect(page.getByRole("alert")).toBeVisible(); } },
  { id: "admin-measures-rows", row: 4, state: "Met, Not met and Not measured yet rows", role: HUB, address: "/admin/success-measures",
    open: openMeasures },
  { id: "admin-measures-result-refusal", row: 4, state: "result form with a refusal", role: HUB, address: "/admin/success-measures",
    open: async (page) => {
      await openMeasures(page);
      await sendOnly(page, "**/api/v1/admin/success-measures/**", "POST", problem(400, "bad_request", "checkedBy"));
      await page.getByTestId("admin-enter-result-six-week-question").click();
      await expect(page.getByTestId("manual-result-form")).toBeVisible();
      await page.getByRole("radio", { name: "Met", exact: true }).check();
      await page.getByLabel("Date of the check").fill(new Date().toISOString().slice(0, 10));
      await page.getByLabel("Who checked").fill("Picture Checker");
      await page.getByRole("button", { name: "Save result" }).click();
      await expect(page.getByTestId("manual-result-form").getByRole("alert")).toBeVisible();
    } },
  // 5. Access report
  { id: "access-report-before-period", row: 5, state: "before a period is chosen", role: "compliance_reviewer", address: "/access-report", open: openReport },
  { id: "access-report-loading", row: 5, state: "loading", role: "compliance_reviewer", loading: true, address: "/access-report",
    open: async (page) => { await getOnly(page, REPORT_READ, hold); await openReport(page); await showPeriod(page, -20_000, -2_000); await expect(page.getByTestId("access-report")).toBeVisible(); } },
  { id: "access-report-rows", row: 5, state: "rows", role: "compliance_reviewer", address: "/access-report",
    open: async (page) => { await openReport(page); await showPeriod(page, -20_000, -2_000); await expect(page.getByTestId(/^access-report-row-/).first()).toBeVisible(); } },
  { id: "access-report-empty-period", row: 5, state: "empty period", role: "compliance_reviewer", address: "/access-report",
    open: async (page) => { await openReport(page); await showPeriod(page, -61, -60); await expect(page.getByText("No access report entries for this period.")).toBeVisible(); } },
  { id: "access-report-refused-period", row: 5, state: "refused period", role: "compliance_reviewer", address: "/access-report",
    open: async (page) => {
      await getOnly(page, REPORT_READ, problem(400, "bad_request"));
      await openReport(page);
      await showPeriod(page, -20_000, -2_000);
      await expect(page.getByTestId("access-report").getByRole("alert")).toBeVisible();
    } },
  { id: "access-report-read-error", row: 5, state: "read error", role: "compliance_reviewer", address: "/access-report",
    open: async (page) => {
      await getOnly(page, REPORT_READ, problem(503, "unavailable"));
      await openReport(page);
      await showPeriod(page, -20_000, -2_000);
      await expect(page.getByTestId("access-report").getByRole("alert")).toBeVisible();
    } },
  // 8. Changed: the register list filter (CR-13). The engager who may open the interaction sees the retired role offered.
  { id: "register-filter-retired-role", row: 8, state: "a retired role offered, (no longer in use)", role: "engager", user: () => retiredCategoryIssue().viewer,
    open: async (page) => {
      await moveTo(page, "/stakeholders");
      const role = page.getByRole("combobox", { name: /role seen/i });
      await expect(role).toBeVisible();
      // The retired roles come from the list read, which took over 5 s under this run's load in two of four picture runs
      // (12 Dec). A picture waits for its state; speed is not judged here (WVR-PERF-01).
      await expect(role.locator("option", { hasText: "(no longer in use)" }).first()).toBeAttached({ timeout: PICTURE_WAIT_MILLISECONDS });
    } },
  // 9. Changed: a record page (CR-15), a retired name with "(Retired)".
  { id: "record-page-retired-name", row: 9, state: "a retired name with (Retired)", role: "engager", user: () => retiredCategoryIssue().viewer,
    open: async (page) => {
      await moveTo(page, `/framework/records/issue/${retiredCategoryIssue().issueId}`);
      await expect(page.getByText(/\(Retired\)/).first()).toBeVisible();
    } },
  // 6. Without the role
  { id: "admin-refused", row: 6, state: "refused", role: "engager",
    open: async (page) => { await moveTo(page, "/admin"); await expect(page.getByTestId("page-area")).toContainText(/can.t open/i); } },
  { id: "access-report-refused", row: 6, state: "refused (access report)", role: "engager",
    open: async (page) => { await moveTo(page, "/access-report"); await expect(page.getByTestId("page-area")).toContainText(/can.t open/i); } },
] as AdminState[]).map(fromTheTop);

/** Rows 1 to 6, the ones pictured in dark and contrast as well as light. */
export const THEMED_ROWS = [1, 2, 3, 4, 5, 6] as const;
/** The screens a speed check loads: one address per screen of rows 1 to 5, five loads each. */
export const SPEED_ADDRESSES: ReadonlyArray<{ role: AdminRole; address: string }> = [
  { role: HUB, address: "/admin/reference-lists" }, { role: HUB, address: "/admin/settings" },
  { role: HUB, address: "/admin/usage" }, { role: HUB, address: "/admin/success-measures" },
  { role: "compliance_reviewer", address: "/access-report" },
];
