// F-025 T005 (TS-07, TS-08 unit part; FR-001, FR-003, FR-004, SC-001; CR-F025-01). Written first: it fails until T008 adds
// the rule `owned-stakeholder-assessment` to `decideAction`. The facts say who currently owns the assessment's
// stakeholder (`stakeholderOwners`, read as the user); the decision is F-006's, and no F-025 code tests a role name.
import { describe, expect, it } from "vitest";
import type { StoredRecord } from "../../connectors/record-store/port";
import { decideAction, ROLE_IDS, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import { withStakeholderOwners } from "../../services/bff/src/access/record-facts";

const ME = "00000000-0000-4000-8000-00000000a501";
const COLLEAGUE = "00000000-0000-4000-8000-00000000a502";

/** A user holding this role in the network scope, cleared to restricted, so only the rule under test decides. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [],
  };
}

// ASSUMPTION (T005): the assessment's facts carry its stakeholder's scope and sensitivity (the store's child-of rule)
// and `stakeholderOwners`, the hub user ids of the stakeholder's current primary and secondary owners.
const assessmentFacts = (stakeholderOwners?: string[]): RecordFacts => ({
  table: "srih_assessment", kindClass: "business", scope: "network", sensitivity: "general", hasParent: true, isLink: false,
  ...(stakeholderOwners === undefined ? {} : { stakeholderOwners }),
} as RecordFacts);

/** The roles that hold `create` on the business class today. Only these can ever create an assessment (CR-F025-01 part A). */
const ROLES_THAT_MAY_CREATE: RoleId[] = ["engager", "relationship_owner", "se_lead", "data_steward"];

describe("TS-07 create on an assessment needs the caller to be a current owner of the stakeholder", () => {
  for (const role of ROLES_THAT_MAY_CREATE) {
    it(`fr_001 ${role} creates when the caller is in the owner facts`, () => {
      expect(decideAction(holding(role), "create", assessmentFacts([ME])).allowed).toBe(true);
      expect(decideAction(holding(role), "create", assessmentFacts([COLLEAGUE, ME])).allowed).toBe(true);
    });

    it(`fr_001 ${role} is refused when only a colleague owns the stakeholder`, () => {
      expect(decideAction(holding(role), "create", assessmentFacts([COLLEAGUE])).allowed).toBe(false);
    });

    it(`fr_003 ${role} is refused when the stakeholder has no current owner`, () => {
      expect(decideAction(holding(role), "create", assessmentFacts([])).allowed).toBe(false);
    });
  }

  it("fr_003 a missing owner fact grants nothing, for every role", () => {
    for (const role of ROLE_IDS) expect(decideAction(holding(role), "create", assessmentFacts()).allowed, role).toBe(false);
  });

  it("fr_001 a role with no create right on the business class is refused even when it owns the stakeholder", () => {
    const refused = ROLE_IDS.filter((role) => !ROLES_THAT_MAY_CREATE.includes(role));
    expect(refused.length).toBeGreaterThan(0);
    for (const role of refused) expect(decideAction(holding(role), "create", assessmentFacts([ME])).allowed, role).toBe(false);
  });

  it("fr_001 a user with no role is refused", () => {
    expect(decideAction({ ...holding("relationship_owner"), roles: [] }, "create", assessmentFacts([ME])).allowed).toBe(false);
  });
});

describe("TS-08 an assessment is never changed or deleted", () => {
  const CHANGES: Action[] = ["edit", "delete"];

  for (const action of CHANGES) {
    it(`fr_004 ${action} is refused for every role, the owner of the stakeholder included`, () => {
      for (const role of ROLE_IDS) {
        const decision = decideAction(holding(role), action, assessmentFacts([ME]));
        expect(decision.allowed, `${role} ${action}`).toBe(false);
      }
    });
  }

  it("fr_004 the hub administrator and the support administrator while elevated are refused too", () => {
    const elevated: UserAccess = { ...holding("support_admin"), elevatedForSupport: true };
    for (const action of CHANGES) {
      expect(decideAction(holding("hub_administrator"), action, assessmentFacts([ME])).allowed).toBe(false);
      expect(decideAction(elevated, action, assessmentFacts([ME])).allowed).toBe(false);
    }
  });
});

describe("TS-07 the owner facts are the current primary and secondary owners, read as the user", () => {
  const NOW = new Date("2026-12-09T00:00:00Z");
  const assignment = (internalUser: string, assignmentType: string, end?: string): StoredRecord =>
    ({ id: `${assignmentType}-${internalUser}`, version: "1", assignmentType, internalUser, ...(end ? { end } : {}) } as unknown as StoredRecord);
  const base = assessmentFacts();

  it("fr_001 a current primary and a current secondary owner are both listed", () => {
    const facts = withStakeholderOwners(base, [assignment(ME, "primary-owner"), assignment(COLLEAGUE, "secondary")], NOW);
    expect(facts.stakeholderOwners).toEqual([ME, COLLEAGUE]);
    expect(decideAction(holding("relationship_owner"), "create", facts).allowed).toBe(true);
  });

  it("fr_001 a steward never counts as an owner", () => {
    const facts = withStakeholderOwners(base, [assignment(ME, "steward")], NOW);
    expect(facts.stakeholderOwners).toEqual([]);
    expect(decideAction(holding("data_steward"), "create", facts).allowed).toBe(false);
  });

  it("fr_003 an owner whose assignment ended before now no longer counts, and one ending later still does", () => {
    const ended = withStakeholderOwners(base, [assignment(ME, "primary-owner", "2026-12-01")], NOW);
    expect(decideAction(holding("relationship_owner"), "create", ended).allowed).toBe(false);
    const ending = withStakeholderOwners(base, [assignment(ME, "primary-owner", "2026-12-31")], NOW);
    expect(decideAction(holding("relationship_owner"), "create", ending).allowed).toBe(true);
  });

  it("fr_003 no assignment rows leaves no owners, so nothing is granted", () => {
    expect(withStakeholderOwners(base, [], NOW).stakeholderOwners).toEqual([]);
  });
});

describe("TS-07 the rule touches no other table", () => {
  const otherFacts = (table: string, changes: Partial<RecordFacts> = {}): RecordFacts => ({
    table, kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE, hasParent: false, isLink: false, ...changes,
  });

  it("fr_001 a Relationship Owner still creates an interaction with no owner fact (F-006 rights unchanged)", () => {
    expect(decideAction(holding("relationship_owner"), "create", otherFacts("srih_interaction")).allowed).toBe(true);
  });

  it("fr_004 a Relationship Owner still edits an organisation they own, and a Data Steward still edits any (F-006 rights unchanged)", () => {
    expect(decideAction(holding("relationship_owner"), "edit", otherFacts("account", { responsiblePerson: ME })).allowed).toBe(true);
    expect(decideAction(holding("data_steward"), "edit", otherFacts("account")).allowed).toBe(true);
  });

  it("fr_004 the owner facts change nothing for a table that is not an assessment", () => {
    const withOwners = otherFacts("srih_interaction", { stakeholderOwners: [] } as Partial<RecordFacts>);
    expect(decideAction(holding("relationship_owner"), "create", withOwners).allowed).toBe(true);
  });
});
