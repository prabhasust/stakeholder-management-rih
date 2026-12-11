// CR-F027-02: who may use a Personal View, and that the new grant widens nothing else (FR-023, BRU-003;
// DEC-F027-15). The owner-only rule, tested with the table itself (CR-F027-01), narrows every right to the owner.
import { describe, expect, it } from "vitest";
import {
  decideAction, kindClassOf, ROLE_IDS, ROLE_RIGHTS, type Action, type RecordFacts, type RoleId, type UserAccess,
} from "../../packages/access-model";
import { areasFor } from "../../packages/access-model/areas";
import * as mockRights from "../../mocks/record-store/role-rights-copy";
import { roleStep } from "../../services/bff/src/access/access-request";

const ME = "00000000-0000-4000-8000-00000000f021";
const BUSINESS_ROLES: RoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
const OTHER_ROLES: RoleId[] = ["hub_administrator", "compliance_reviewer", "support_admin"];
const ACTIONS: Action[] = ["view", "create", "edit", "delete"];

const holding = (role: RoleId): UserAccess => ({
  hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "general" },
  holdsColumnProfile: false, hubWideClearance: "general", hiddenFields: [],
});

const view = (table = "srih_personalview"): RecordFacts => ({
  table, kindClass: "business", scope: "hub-wide", sensitivity: "general", owner: ME, responsiblePerson: ME,
  hasParent: false, isLink: false,
});

describe("CR-F027-02 the personal-view grant", () => {
  it("fr_023 a personal view is a business record", () => {
    expect(kindClassOf("srih_personalview")).toBe("business");
    expect(mockRights.rolesMayViewEntitySet(["executive"], "srih_personalviews")).toBe(true);
    expect(mockRights.rolesMayViewEntitySet(["hub_administrator"], "srih_personalviews")).toBe(false);
  });

  it.each(BUSINESS_ROLES)("fr_023 %s may view, create, edit and delete their own view", (role) => {
    for (const action of ACTIONS) {
      expect(ROLE_RIGHTS[role][action].some((grant) => grant.condition === "personal-view"), action).toBe(true);
      expect(roleStep(holding(role), action, "business", "srih_personalview"), action).toBeUndefined();
      expect(decideAction(holding(role), action, view()).allowed, action).toBe(true);
    }
  });

  it.each(OTHER_ROLES)("fr_023 %s holds no right on a personal view", (role) => {
    for (const action of ACTIONS) expect(decideAction(holding(role), action, view()).allowed, action).toBe(false);
  });

  it("fr_023 on any other table the condition grants nothing, so no role gains a right", () => {
    for (const action of ["create", "edit", "delete"] as const) {
      // The executive holds no create, edit or delete right on the register: the new grants must not give one.
      expect(decideAction(holding("executive"), action, view("account")).allowed, action).toBe(false);
      expect(roleStep(holding("executive"), action, "business", "account")?.allowed, action).toBe(false);
      expect(roleStep(holding("executive"), action, "business")?.allowed, action).toBe(false);
    }
    expect(areasFor(holding("executive")).actions.business).toEqual(["view", "export"]);
  });

  it("fr_023 another user's view is not found, whatever the role", () => {
    for (const role of ROLE_IDS) {
      const theirs = { ...view(), owner: "00000000-0000-4000-8000-00000000f022" };
      expect(decideAction(holding(role), "view", theirs).allowed, role).toBe(false);
    }
  });
});
