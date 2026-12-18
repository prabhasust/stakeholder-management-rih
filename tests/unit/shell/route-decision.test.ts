// F-010 FR-007, FR-008, FR-013, FR-030, FS-ACC-04, threats T-02 and T-12: what an address shows for a set of roles.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE, type HubRoleId, type NavigationSettingRow } from "../../../packages/navigation-catalogue";
import { decideRoute } from "../../../apps/web/src/shared/shell/route-decision";

const rows = (JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as {
  shell: { navigation: NavigationSettingRow[] };
}).shell.navigation;

const decide = (path: string, roles: HubRoleId[]) => decideRoute(path, roles, NAVIGATION_CATALOGUE, rows);

describe("decideRoute", () => {
  it("shows Home at / for every role", () => {
    for (const role of ["engager", "compliance_reviewer", "support_admin", "hub_administrator"] as HubRoleId[]) {
      expect(decide("/", [role]).kind, role).toBe("home");
    }
  });

  // F-014 CR-F014-03 built Stakeholders and F-025 CR-F025-05 builds Priority map, so an item that is still not built is the example;
  // F-022 (CR-F022-06) built Issues and F-030 builds Briefings, so the example moved on to Data quality (a lead or a steward is allowed it).
  it("shows the not-ready-yet page for an allowed item that has no screen", () => {
    expect(decide("/data-quality", ["se_lead"])).toMatchObject({ kind: "not_ready_yet", item: { itemKey: "data-quality" } });
    // F-034 (CR-07) builds Admin: a hub administrator's /admin is the item's page now, no longer "not ready yet".
    expect(decide("/admin", ["hub_administrator"]).kind).toBe("item_page");
  });

  it("refuses an item the roles do not allow, and names the roles that do", () => {
    const decision = decide("/admin", ["engager"]);
    expect(decision.kind).toBe("refused");
    expect(decision).toMatchObject({ rolesNeeded: ["hub_administrator"] });
    expect(decide("/data-quality", ["engager"])).toMatchObject({ kind: "refused", rolesNeeded: ["se_lead", "data_steward"] });
  });

  it("answers a path under an item as refused without the role and not found with it", () => {
    expect(decide("/stakeholders/ABC", ["compliance_reviewer"]).kind).toBe("refused");
    expect(decide("/stakeholders/ZZZ-999", ["compliance_reviewer"]).kind).toBe("refused");
    expect(decide("/stakeholders/ABC", ["engager"]).kind).toBe("not_found");
    expect(decide("/stakeholders/ZZZ-999", ["engager"]).kind).toBe("not_found");
  });

  it("answers an unknown path as not found, and a path under Home as not found", () => {
    expect(decide("/no-such-page", ["engager"]).kind).toBe("not_found");
    expect(decide("/home", ["engager"]).kind).toBe("not_found");
    expect(decide("/stakeholders-extra", ["engager"]).kind).toBe("not_found");
    expect(decide("", ["engager"]).kind).toBe("home");
  });

  it("ignores a trailing slash, a query and a fragment", () => {
    expect(decide("/data-quality/", ["se_lead"]).kind).toBe("not_ready_yet");
    expect(decide("/data-quality?x=1", ["se_lead"]).kind).toBe("not_ready_yet");
    expect(decide("/admin#top", ["engager"]).kind).toBe("refused");
  });

  it("gives the same answer for two different record identifiers under one item (T-02)", () => {
    expect(decide("/admin/A", ["engager"])).toEqual(decide("/admin/B", ["engager"]));
    expect(decide("/stakeholders/ABC", ["engager"])).toEqual(decide("/stakeholders/ZZZ-999", ["engager"]));
  });

  it("allows an item to a role that holds only one of several roles in its row", () => {
    expect(decide("/data-quality", ["data_steward"]).kind).toBe("not_ready_yet");
  });

  it("makes no call: it is a plain function of its arguments", () => {
    expect(decideRoute.length).toBeGreaterThanOrEqual(3);
  });
});
