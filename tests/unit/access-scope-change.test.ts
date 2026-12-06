// T061 (T-SCH-01, T-SCH-02, T-SCH-03 unit parts; AM-07; FR-013, FR-014, BRU-11): a record's scope or sensitivity
// changes only by an S&E lead who holds the current and the target scope and is cleared to the old and the new level
// in them; the record has no parent and is not a link; the target is a team scope (CHK019).
import { describe, expect, it } from "vitest";
import { decideScopeChange, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

function user(roles: RoleId[], changes: Partial<UserAccess> = {}): UserAccess {
  return {
    hubUserId: "00000000-0000-4000-8000-00000000d001", roles, scopes: ["network", "retail-facing"],
    clearance: { network: "restricted", "retail-facing": "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [], ...changes,
  };
}

const record: RecordFacts = { table: "srih_interaction", kindClass: "business", scope: "network", sensitivity: "general", hasParent: false, isLink: false };
const toRetailSensitive = { scope: "retail-facing", sensitivity: "sensitive" } as const;

describe("T-SCH-01 the S&E lead with both scopes and both levels", () => {
  it("fr_013 is allowed", () => {
    expect(decideScopeChange(user(["se_lead"]), record, toRetailSensitive).allowed).toBe(true);
  });

  it("fr_013 a level-only change in the same scope is allowed", () => {
    expect(decideScopeChange(user(["se_lead"]), record, { scope: "network", sensitivity: "restricted" }).allowed).toBe(true);
  });
});

describe("T-SCH-02 everyone else, and a lead without the scopes or levels, is refused", () => {
  it.each(["engager", "relationship_owner", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"] as const)(
    "fr_013 %s is refused with receipt action", (role) => {
      expect(decideScopeChange(user([role]), record, toRetailSensitive)).toMatchObject({ allowed: false, reason: "scope_change_refused", receipt: "action" });
    },
  );

  it("fr_013 a lead who does not hold the target scope is refused", () => {
    const networkOnly = user(["se_lead"], { scopes: ["network"], clearance: { network: "restricted" } });
    expect(decideScopeChange(networkOnly, record, toRetailSensitive)).toMatchObject({ allowed: false, reason: "scope_change_refused", receipt: "action" });
  });

  it("fr_013 a lead not cleared to the new level is refused with receipt sensitivity", () => {
    const retailGeneral = user(["se_lead"], { clearance: { network: "restricted", "retail-facing": "general" } });
    expect(decideScopeChange(retailGeneral, record, toRetailSensitive)).toMatchObject({ allowed: false, receipt: "sensitivity" });
  });

  it("fr_013 a lead not cleared to the old level cannot see the record: receipt scope, as for a missing record", () => {
    const networkGeneral = user(["se_lead"], { clearance: { network: "general", "retail-facing": "restricted" } });
    expect(decideScopeChange(networkGeneral, { ...record, sensitivity: "sensitive" }, toRetailSensitive)).toMatchObject({ allowed: false, receipt: "scope" });
  });

  it("fr_002 a user with no role is refused with receipt role", () => {
    expect(decideScopeChange(user([]), record, toRetailSensitive)).toMatchObject({ allowed: false, reason: "no_role", receipt: "role" });
  });
});

describe("T-SCH-03 records whose scope follows another record, and targets a team cannot hold", () => {
  it("fr_014 a record with a parent is bad data naming the field", () => {
    expect(decideScopeChange(user(["se_lead"]), { ...record, hasParent: true }, toRetailSensitive)).toEqual({ allowed: false, reason: "bad_data", field: "scope" });
  });

  it("fr_014 a link is bad data naming the field", () => {
    expect(decideScopeChange(user(["se_lead"]), { ...record, table: "srih_link", isLink: true }, toRetailSensitive)).toEqual({ allowed: false, reason: "bad_data", field: "scope" });
  });

  it.each(["hub-wide", "network-and-retail-facing"] as const)("fr_014 a target of %s is refused (CHK019)", (scope) => {
    const target = { scope, sensitivity: "general" } as unknown as typeof toRetailSensitive;
    expect(decideScopeChange(user(["se_lead"]), record, target)).toMatchObject({ allowed: false, reason: "scope_change_refused", receipt: "action" });
  });
});
