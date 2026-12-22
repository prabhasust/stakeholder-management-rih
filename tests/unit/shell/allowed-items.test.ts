// F-010 FR-004, FR-005, FR-006, FS-ACC-01, FS-ACC-10: which navigation items a set of roles may see.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  allowedGroups,
  allowedItemKeys,
  type HubRoleId,
  type NavigationSettingRow,
} from "../../../packages/navigation-catalogue";

const rows = (JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as {
  shell: { navigation: NavigationSettingRow[] };
}).shell.navigation;

const BUSINESS_ITEMS = [
  // "feed" (F-035 CR-F035-05 B) is listed for the six roles that view business records.
  "my-commitments", "feed", "stakeholders", "organisations", "priority-map", "interactions",
  // "policy-watch" (F-045 CR-F045-09) follows Accountability for the same six roles.
  "issues", "positions", "risks", "accountability", "policy-watch", "dashboards", "briefings",
];

// F-033 CR-F033-04 part A: Knowledge sessions for S&E leads and data stewards, Migration review for data stewards.
// They sit in catalogue order: Knowledge sessions after Accountability, Migration review after Data quality.
// "feed" (F-035) is listed for these two roles as for every role that views business records.
const businessItemsWithSessions = [
  "my-commitments", "feed", "stakeholders", "organisations", "priority-map", "interactions",
  "issues", "positions", "risks", "accountability", "knowledge-sessions", "policy-watch", "dashboards", "briefings",
];

/** The FR-006 table, written out by role. */
const EXPECTED: Record<HubRoleId, string[]> = {
  engager: ["home", "capture-inbox", ...BUSINESS_ITEMS],
  relationship_owner: ["home", "capture-inbox", ...BUSINESS_ITEMS],
  se_lead: ["home", "capture-inbox", ...businessItemsWithSessions, "data-quality"],
  approver: ["home", ...BUSINESS_ITEMS],
  data_steward: ["home", ...businessItemsWithSessions, "data-quality", "migration"],
  executive: ["home", ...BUSINESS_ITEMS],
  hub_administrator: ["home", "admin"],
  compliance_reviewer: ["home", "access-report"], // F-034 (CR-07): the access report is the reviewer's page
  support_admin: ["home"],
};

describe("allowedItemKeys", () => {
  for (const [role, expected] of Object.entries(EXPECTED)) {
    it(`gives ${role} its FR-006 row`, () => {
      expect(allowedItemKeys([role as HubRoleId], rows)).toEqual(expected);
    });
  }

  it("gives two roles the union, in catalogue order", () => {
    expect(allowedItemKeys(["hub_administrator", "data_steward"], rows)).toEqual([...EXPECTED.data_steward, "admin"]);
  });

  it("gives Support Admin Home only, Compliance Reviewer Home and Access report, and Hub Administrator Home and Admin", () => {
    expect(allowedItemKeys(["compliance_reviewer"], rows)).toEqual(["home", "access-report"]);
    expect(allowedItemKeys(["support_admin"], rows)).toEqual(["home"]);
    expect(allowedItemKeys(["hub_administrator"], rows)).toEqual(["home", "admin"]);
  });

  it("gives no item to no role", () => {
    expect(allowedItemKeys([], rows)).toEqual([]);
  });
});

describe("allowedGroups", () => {
  it("leaves out a group with no allowed item", () => {
    const groups = allowedGroups(allowedItemKeys(["hub_administrator"], rows));
    expect(groups.map((group) => group.title)).toEqual(["My work", "Care"]);
    expect(groups[1].items.map((item) => item.itemKey)).toEqual(["admin"]);
  });

  it("keeps the group order My work, Relationships, Engagement, Insight, Care", () => {
    const groups = allowedGroups(allowedItemKeys(["se_lead"], rows));
    expect(groups.map((group) => group.title)).toEqual(["My work", "Relationships", "Engagement", "Insight", "Care"]);
  });
});
