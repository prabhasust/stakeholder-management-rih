// F-023 T011 (FR-010, FR-011; FS-ACC-01, FS-ACC-02; CR-F023-02): the escalation right is one F-006 grant. `approve`
// on a risk is allowed to SRIH S&E Lead and refused to every other role; the grant gives nothing on another table; and
// the three new tables are class business, so their rights are decided like any business record's.
import { describe, expect, it } from "vitest";
import { decideAction, type RecordFacts } from "../../packages/access-model/decide-action";
import { kindClassOf } from "../../packages/access-model/kind-classes";
import { ROLE_RIGHTS } from "../../packages/access-model/role-rights";
import type { UserAccess } from "../../packages/access-model/user-access";
import type { RoleId } from "../../packages/access-model/vocabulary";

const userWith = (role: RoleId): UserAccess => ({
  hubUserId: "00000000-0000-4000-8000-000000000001", roles: [role], scopes: ["network"], clearance: { network: "restricted" },
  holdsColumnProfile: false, hubWideClearance: "restricted", hiddenFields: [],
});

const record = (table: string): RecordFacts => ({
  table, kindClass: "business", scope: "network", sensitivity: "general", hasParent: false, isLink: false,
  responsiblePerson: "00000000-0000-4000-8000-000000000001",
});

describe("CR-F023-02 the escalation grant", () => {
  it("fr_010 approve on a risk is allowed to SRIH S&E Lead only", () => {
    const allowed = (Object.keys(ROLE_RIGHTS) as RoleId[]).filter((role) => decideAction(userWith(role), "approve", record("srih_risk")).allowed);
    expect(allowed).toEqual(["se_lead"]);
  });

  it("fr_011 gives the S&E Lead no approve right on any other table", () => {
    for (const table of ["srih_issue", "srih_interaction", "account", "contact", "srih_positionversion", "srih_riskescalation"]) {
      expect(decideAction(userWith("se_lead"), "approve", record(table)).allowed, table).toBe(false);
    }
  });

  it("fr_019 the three new tables are class business", () => {
    for (const table of ["srih_riskescalation", "srih_escalationevent", "srih_riskrelation"]) expect(kindClassOf(table)).toBe("business");
  });
});
