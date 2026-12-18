// F-033 T053 and T047 (FR-011, FR-027, CR-F033-04 part A; NFR-005): the two navigation items the migration and knowledge screens sit
// behind. Migration review is for the data steward only; Knowledge sessions is for data stewards and S&E leads. Anyone else is
// refused by the shell on both items and on the addresses under them. Synthetic roles only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allowedItemKeys, NAVIGATION_CATALOGUE, type HubRoleId, type NavigationSettingRow } from "../../packages/navigation-catalogue";
import { decideRoute } from "../../apps/web/src/shared/shell/route-decision";

const rows = (JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated-local.json", "utf8")) as { shell: { navigation: NavigationSettingRow[] } }).shell.navigation;
const ALL_ROLES: HubRoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];
const rolesSeeing = (itemKey: string) => ALL_ROLES.filter((role) => allowedItemKeys([role], rows).some((key) => key === itemKey));
const AN_ID = "3f1c0a52-9d4e-4b7a-8c11-2f6d7e9a1b34";

describe("CR-F033-04 A navigation items", () => {
  it("fr_011 the catalogue holds Migration review at /migration and Knowledge sessions at /knowledge-sessions", () => {
    expect(NAVIGATION_CATALOGUE.find((item) => item.itemKey === "migration")).toMatchObject({ title: "Migration review", path: "/migration", groupKey: "care" });
    expect(NAVIGATION_CATALOGUE.find((item) => item.itemKey === "knowledge-sessions")).toMatchObject({ title: "Knowledge sessions", path: "/knowledge-sessions", groupKey: "engagement" });
  });

  it("fr_011 only the data steward sees Migration review", () => {
    expect(rolesSeeing("migration")).toEqual(["data_steward"]);
  });

  it("fr_027 data stewards and S&E leads see Knowledge sessions, and no other role does", () => {
    expect(rolesSeeing("knowledge-sessions")).toEqual(["se_lead", "data_steward"]);
  });

  it("fr_011 any other role is refused on the item's address and on an address under it", () => {
    const owners = new Set(["migration", "knowledge-sessions"]);
    for (const path of ["/migration", `/migration/${AN_ID}`, "/knowledge-sessions", `/knowledge-sessions/${AN_ID}`]) {
      expect(decideRoute(path, ["engager", "relationship_owner", "approver"], NAVIGATION_CATALOGUE, rows, owners).kind, path).toBe("refused");
    }
  });
});
