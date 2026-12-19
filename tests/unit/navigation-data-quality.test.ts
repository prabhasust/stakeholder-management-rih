// F-031 T022 (FR-010, FR-021; CR-F031-08 part A; Story 4 scenario 5): the navigation item `care/data-quality` is built, titled
// "Data quality" and opens `/data-quality`. Only the data steward and the S&E lead see it; any other role is refused by the
// shell on the item's address and on an address under it. The navigation hides what a role cannot use; it is never the
// access control (the doors are, T059). Synthetic roles only. Written before T023 marks the item built.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allowedItemKeys, NAVIGATION_CATALOGUE, type HubRoleId, type NavigationSettingRow } from "../../packages/navigation-catalogue";
import { decideRoute } from "../../apps/web/src/shared/shell/route-decision";

const rows = (JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated-local.json", "utf8")) as { shell: { navigation: NavigationSettingRow[] } }).shell.navigation;
const ALL_ROLES: HubRoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];
const rolesSeeing = (itemKey: string) => ALL_ROLES.filter((role) => allowedItemKeys([role], rows).some((key) => key === itemKey));

describe("CR-F031-08 A the Data quality navigation item", () => {
  it("fr_010 is built, titled Data quality, in Care, and opens /data-quality", () => {
    expect(NAVIGATION_CATALOGUE.find((item) => item.itemKey === "data-quality")).toEqual({
      groupKey: "care", itemKey: "data-quality", title: "Data quality", path: "/data-quality", built: true,
    });
  });

  it("fr_010 only the S&E lead and the data steward see it", () => {
    expect(rolesSeeing("data-quality")).toEqual(["se_lead", "data_steward"]);
  });

  it("fr_010 any other role is refused on the item's address and on an address under it", () => {
    const owners = new Set(["data-quality"]);
    const others: HubRoleId[][] = [["engager"], ["relationship_owner"], ["approver"], ["executive"], ["hub_administrator"], ["compliance_reviewer"], ["support_admin"]];
    let checked = 0;
    for (const roles of others) {
      for (const path of ["/data-quality", "/data-quality/leaver-handover"]) {
        expect(decideRoute(path, roles, NAVIGATION_CATALOGUE, rows, owners).kind, `${roles[0]} ${path}`).toBe("refused");
        checked += 1;
      }
    }
    expect(checked).toBe(14);
  });

  it("fr_010 the data steward and the S&E lead are not refused on the item's address", () => {
    for (const role of ["data_steward", "se_lead"] as const) {
      expect(decideRoute("/data-quality", [role], NAVIGATION_CATALOGUE, rows, new Set(["data-quality"])).kind, role).not.toBe("refused");
    }
  });
});
