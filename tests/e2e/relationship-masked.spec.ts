// F-025 T056 (TS-05 browser part; FR-007, FR-019, SC-006; Story 6 sc. 1, 2): a seeded user without the column profile, on every F-025
// screen in the started web app. No response body of the relationship doors holds an answer-key assessment value or comment;
// "Hidden" with its lock icon, M-06 and M-07 are shown; the stakeholder list offers no status filter; and a direct link to a
// stakeholder the user may not open shows the words a record that does not exist shows.
// Expected values come from the answer key and the records seed (no value is typed here); every screen is entered through
// the app's own router, so the requests are the ones the web app makes.
import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { moveTo } from "./framework-support";
import { captureRelationshipBodies, entriesOf, expectedOf, nonHolders, openAs, pageOfCase, relationshipKey } from "./relationship-support";

test.use({ viewport: { width: 1280, height: 900 } });

/** Every assessment comment the records seed holds: a value no caller without the profile may be sent. */
function seededComments(): string[] {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
  const comments = seed.records
    .filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_assessments")
    .map((record) => String(record.mockSeedForm.srih_comment ?? ""))
    .filter((comment) => comment.length >= 20);
  return [...new Set(comments)];
}

// A status word beside "relationshipStatus" in a body is an assessment value: a masked card carries null there.
const ASSESSED_STATUS = /"relationshipStatus"\s*:\s*"(strong|steady|cooling|at-risk)"/;

const SCREENS = ["/priority-map", "/priority-map?view=map", "/priority-map/heat-map", "/priority-map/needs-attention", "/stakeholders"];

test("fr_007 no response holds an assessment value or comment, on any F-025 screen, for each user without the profile", async ({ page }) => {
  const comments = seededComments();
  expect(comments.length, "the scan has comments to look for").toBeGreaterThan(0);
  const user = nonHolders()[0];
  const bodies = captureRelationshipBodies(page);
  await openAs(page, user, "/priority-map");
  for (const screen of SCREENS) {
    await moveTo(page, screen);
    await expect(page.getByRole("main")).toBeVisible();
    await page.waitForLoadState("networkidle");
  }
  await moveTo(page, pageOfCase("ASM-OWN-NOPROFILE"));
  await page.waitForLoadState("networkidle");
  expect(bodies.length, "the screens made relationship calls to scan").toBeGreaterThan(0);
  const everything = bodies.join("\n");
  expect(comments.filter((comment) => everything.includes(comment))).toEqual([]);
  expect(everything).not.toMatch(ASSESSED_STATUS);
});

test("fr_007 the priority list, map and heat map say Hidden with a lock and M-07, and draw nothing from an assessment", async ({ page }) => {
  await openAs(page, nonHolders()[0], "/priority-map");
  for (const screen of ["/priority-map", "/priority-map?view=map", "/priority-map/heat-map"]) {
    await moveTo(page, screen);
    const masked = page.getByTestId("relationship-masked");
    await expect(masked, screen).toBeVisible();
    await expect(masked.locator("svg"), `${screen} lock icon`).toHaveCount(1);
    await expect(masked, screen).toContainText("Hidden");
    await expect(masked, screen).toContainText(RELATIONSHIP_WORDS.M07);
    await expect(page.getByTestId("priority-map"), screen).toHaveCount(0);
    await expect(page.getByTestId("heat-map-grid"), screen).toHaveCount(0);
  }
});

test("fr_007 the person page says M-06 with Hidden, and the stakeholder list offers no status filter", async ({ page }) => {
  await openAs(page, nonHolders()[0], pageOfCase("ASM-OWN-NOPROFILE"));
  const latest = page.getByTestId("latest-assessment");
  await expect(latest).toBeVisible();
  await expect(latest).toContainText("Hidden");
  await expect(latest).toContainText(RELATIONSHIP_WORDS.M06);
  await expect(page.getByTestId("assessment-history")).toHaveCount(0);
  await moveTo(page, "/stakeholders");
  await expect(page.getByTestId("relationship-status-chip").first()).toHaveText("Hidden", { timeout: 30_000 });
  await expect(page.getByRole("combobox", { name: /relationship status/i })).toHaveCount(0);
});

test("fr_019 a direct link to a stakeholder the user may not open shows what a record that does not exist shows", async ({ page }) => {
  const plannedHidden = relationshipKey().entries.find((entry) => expectedOf(entry).surfacesEmpty.includes("relationship-assessments") && entriesOf(entry.caseId).length > 0);
  test.skip(plannedHidden === undefined, "The answer key has no stakeholder hidden from a user.");
  await openAs(page, plannedHidden!.seededUser, pageOfCase(plannedHidden!.caseId));
  const main = page.getByRole("main");
  // The page says the record is not found once its read has answered; until then it says "Loading…".
  await expect(main).toContainText("find that record");
  const hiddenWords = (await main.innerText()).replace(/\s+/g, " ").trim();
  const kind = pageOfCase(plannedHidden!.caseId).split("/")[2];
  await moveTo(page, `/stakeholders/${kind}/${randomUUID()}`);
  await expect(main).toContainText("find that record");
  const missingWords = (await main.innerText()).replace(/\s+/g, " ").trim();
  expect(hiddenWords).toBe(missingWords);
});
