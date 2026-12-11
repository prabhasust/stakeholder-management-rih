// T037 (T-AREA-01 unit part; FR-007): the allowed-areas answer (data-model section 4). An area is listed exactly when
// the user holds `view` on its class; `admin` needs `edit` on configuration; `profile` is for any role holder. The
// per-class action list holds only actions the user holds somewhere.
import { describe, expect, it } from "vitest";
import { areasFor, BUSINESS_AREAS, type RoleId, type UserAccess } from "../../packages/access-model";

function holding(...roles: RoleId[]): UserAccess {
  return {
    hubUserId: "00000000-0000-4000-8000-00000000d001", roles, scopes: ["network"], clearance: { network: "general" },
    holdsColumnProfile: false, hubWideClearance: "general", hiddenFields: [],
  };
}

describe("T-AREA-01 areas by class (data-model section 4)", () => {
  it("fr_007 a business role gets the business areas and profile, and not admin, access-log or operations", () => {
    const { areas } = areasFor(holding("engager"));
    expect(areas).toEqual(expect.arrayContaining([...BUSINESS_AREAS, "profile"]));
    expect(areas).not.toContain("admin");
    expect(areas).not.toContain("access-log");
    expect(areas).not.toContain("operations");
  });

  it("fr_007 the hub administrator gets admin and operations and no business area", () => {
    const { areas } = areasFor(holding("hub_administrator"));
    expect(areas).toEqual(expect.arrayContaining(["admin", "operations", "profile"]));
    for (const area of BUSINESS_AREAS) expect(areas).not.toContain(area);
  });

  it("fr_007 the compliance reviewer gets access-log and no business area, no admin", () => {
    const { areas } = areasFor(holding("compliance_reviewer"));
    expect(areas).toEqual(expect.arrayContaining(["access-log", "profile"]));
    expect(areas).not.toContain("admin");
    expect(areas).not.toContain("home");
  });

  it("fr_007 the support administrator gets operations and not admin (edit on technical, not configuration)", () => {
    const { areas } = areasFor(holding("support_admin"));
    expect(areas).toContain("operations");
    expect(areas).not.toContain("admin");
  });

  it("fr_007 a user with no role gets no area at all, profile included", () => {
    expect(areasFor(holding())).toEqual({ areas: [], actions: { business: [], report: [], configuration: [], technical: [], totals: [] } });
  });
});

describe("T-AREA-01 the per-class actions", () => {
  it("fr_007 an executive holds view and export on business, view on configuration, nothing else", () => {
    expect(areasFor(holding("executive")).actions).toEqual({
      business: ["view", "export"], report: [], configuration: ["view"], technical: [], totals: [],
    });
  });

  it("fr_007 two roles give the union of their actions", () => {
    expect(areasFor(holding("engager", "approver")).actions.business).toEqual(["view", "create", "edit", "approve", "export"]);
  });
});
