// F-045 T048 (T-NAV-01; FR-003, US1-1, CR-F045-09, DEC-F045-19): the navigation item "Policy watch" sits in Engagement at /policy-watch.
// The six roles that may view business records see it; administrators, compliance reviewers, support and a user with no role do not.
// Synthetic roles only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allowedItemKeys, NAVIGATION_CATALOGUE, type HubRoleId, type NavigationSettingRow } from "../../../packages/navigation-catalogue";
import { BUSINESS_AREAS } from "../../../packages/access-model/areas";

const rows = (JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated-local.json", "utf8")) as { shell: { navigation: NavigationSettingRow[] } }).shell.navigation;
const ALL_ROLES: HubRoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];
const rolesSeeing = (itemKey: string) => ALL_ROLES.filter((role) => allowedItemKeys([role], rows).some((key) => key === itemKey));

describe("T-NAV-01 the Policy watch navigation item (fr_003)", () => {
  it("fr_003 the catalogue holds Policy watch in Engagement at /policy-watch", () => {
    expect(NAVIGATION_CATALOGUE.find((item) => item.itemKey === "policy-watch")).toMatchObject({ title: "Policy watch", path: "/policy-watch", groupKey: "engagement" });
  });

  it("fr_003 the six roles that may view business records see it, and no other role does", () => {
    expect(rolesSeeing("policy-watch")).toEqual(["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"]);
  });

  it("fr_003 a user with no role sees no item at all, so not this one", () => {
    expect(allowedItemKeys([], rows)).not.toContain("policy-watch");
  });

  it("fr_003 the access model names the area", () => {
    expect(BUSINESS_AREAS).toContain("policy-watch");
  });
});
