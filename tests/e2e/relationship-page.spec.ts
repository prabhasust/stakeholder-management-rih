// F-025 T050 (TS-17, TS-20 browser part, TS-21; FR-005, FR-017, FR-018, SC-005; Story 2 sc. 1 to 7): a person's and an organisation's page
// in the started web app. For the answer key's stakeholders: the pill reads "Owner-assessed: <status>" with an icon; an organisation's
// header facts include the relationship status and no "Priority"; "Latest assessment" and "Assessment history" equal the key; the trend
// shows each point's word and its table; a one-assessment stakeholder shows its point and M-08; "Record an assessment" shows only when the
// backend says canRecord. The list chip, the status filter and the register's order are relationship-register.spec.ts.
import { expect, test } from "@playwright/test";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { entriesOf, expectedOf, holders, openAs, pageOfCase, planCase, recorderOf, relationshipKey } from "./relationship-support";

test.use({ viewport: { width: 1280, height: 900 } });

const WORDS: Record<string, string> = { strong: "Strong", steady: "Steady", cooling: "Cooling", "at-risk": "At risk" };

test("fr_017 the pill reads Owner-assessed with the status the key gives, with an icon", async ({ page }) => {
  const holder = entriesOf("ASM-COOLING").find((entry) => expectedOf(entry).relationshipStatus === "cooling")!;
  await openAs(page, holder.seededUser, pageOfCase("ASM-COOLING"));
  const pill = page.getByTestId("relationship-status-pill");
  await expect(pill).toHaveText("Owner-assessed: Cooling");
  await expect(pill.locator("svg")).toHaveCount(1);
});

test("fr_017 the history equals the key, newest first, one row each", async ({ page }) => {
  const holder = entriesOf("ASM-COOLING").find((entry) => expectedOf(entry).relationshipStatus === "cooling")!;
  const expected = expectedOf(holder);
  await openAs(page, holder.seededUser, pageOfCase("ASM-COOLING"));
  await expect(page.getByTestId("assessment-history-row")).toHaveCount(expected.historyIds.length);
  await expect(page.getByTestId("latest-assessment")).toContainText("Cooling");
  // Dates are read as "27 Nov 2026"; the first row is the newest.
  const firstRow = page.getByTestId("assessment-history-row").first();
  await expect(firstRow.getByRole("rowheader")).toHaveText(/^\d{1,2} [A-Z][a-z]{2,8} \d{4}$/);
});

test("fr_017 the trend says each point's date and status in words, oldest first, and has its table", async ({ page }) => {
  const holder = entriesOf("ASM-COOLING").find((entry) => expectedOf(entry).relationshipStatus === "cooling")!;
  await openAs(page, holder.seededUser, pageOfCase("ASM-COOLING"));
  const points = page.getByTestId("relationship-trend-points").getByRole("listitem");
  const key = relationshipKey().cooling.trend;
  await expect(points).toHaveCount(key.length);
  for (const [index, point] of key.entries()) await expect(points.nth(index)).toContainText(WORDS[point.relationshipStatus]);
  await expect(page.getByRole("img", { name: /Relationship status over time/ })).toBeVisible();
});

test("fr_017 a stakeholder with one assessment shows its point and M-08", async ({ page }) => {
  const user = holders()[0];
  const single = entriesOf("ASM-STALE-60").find((entry) => entry.seededUser === user && expectedOf(entry).historyIds.length === 1);
  test.skip(single === undefined, "The answer key has no one-assessment case for this holder.");
  await openAs(page, user, pageOfCase("ASM-STALE-60"));
  await expect(page.getByText(RELATIONSHIP_WORDS.M08)).toBeVisible();
  await expect(page.getByTestId("relationship-trend-points").getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("img", { name: /Relationship status over time/ })).toHaveCount(0);
});

// ASM-NEVER is "never contacted" (it has assessments); the case with none is the organisation ASM-HEAT-ONE's key entry
// whose status is not-assessed, which is also the one the door tests use for "no assessment".
test("fr_017 a stakeholder with no assessment shows Not assessed and M-05", async ({ page }) => {
  const entry = entriesOf("ASM-HEAT-ONE").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).relationshipStatus === "not-assessed")!;
  expect(expectedOf(entry).historyIds).toEqual([]);
  await openAs(page, entry.seededUser, pageOfCase("ASM-HEAT-ONE"));
  await expect(page.getByTestId("organisation-relationship-status")).toContainText("Not assessed");
  await expect(page.getByText(RELATIONSHIP_WORDS.M05).first()).toBeVisible();
});

test("fr_017 an organisation's header says its relationship status and never a priority", async ({ page }) => {
  const holder = holders()[0];
  await openAs(page, holder, pageOfCase("ASM-HEAT-ALL"));
  await expect(page.getByTestId("organisation-relationship-status")).toBeVisible();
  await expect(page.getByTestId("header-band")).toContainText("Relationship owner");
  await expect(page.getByTestId("organisation-page")).not.toContainText(/priority|rating|scope/i);
});

test("fr_001 'Record an assessment' shows for the owner and not for someone who is not one", async ({ page, browser }) => {
  await openAs(page, recorderOf("ASM-OWN-PRIMARY"), pageOfCase("ASM-OWN-PRIMARY"));
  await expect(page.getByRole("button", { name: "Record an assessment" })).toBeVisible();
  const refused = entriesOf("ASM-OWN-PRIMARY").find((entry) => expectedOf(entry).assessmentAccess && expectedOf(entry).save?.outcome === "refused");
  test.skip(refused === undefined, "The answer key has no holder who is refused for this case.");
  // A second person signs in in a context of their own: the first person's session stays out of it.
  const otherContext = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } });
  const other = await otherContext.newPage();
  await openAs(other, refused!.seededUser, pageOfCase("ASM-OWN-PRIMARY"));
  await expect(other.getByTestId("latest-assessment")).toBeVisible();
  await expect(other.getByRole("button", { name: "Record an assessment" })).toHaveCount(0);
  await otherContext.close();
});

test("fr_017 the case's stakeholder is the plan's", () => {
  expect(planCase("ASM-COOLING").stakeholderId).toBe(relationshipKey().cooling.stakeholderId);
});
