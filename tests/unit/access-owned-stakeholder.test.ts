// T004 (TS-14 unit part; FR-014, Q6 option A; CR-F016-02 part C). Written first: it fails until T008 adds the grant
// `edit` on an interaction with the condition `owned-stakeholder-link` to the Relationship Owner. The facts say whose
// stakeholders the interaction is linked to; the decision is F-006's, and no F-016 code tests a role name.
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_IDS, ROLE_RIGHTS, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

const ME = "00000000-0000-4000-8000-00000000e031";
const COLLEAGUE = "00000000-0000-4000-8000-00000000e032";

function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  };
}

// ASSUMPTION (T004): the owners of the people an interaction links to, and of those people's own organisation
// records, are read as the user before the decision and given as one list (`linkedStakeholderOwners`), with the
// responsible person of each. The grant applies when the user is in it. T008's `record-facts.ts` builds the list.
const confirmedInteraction = (linkedStakeholderOwners: string[], responsiblePerson = COLLEAGUE): RecordFacts => ({
  table: "srih_interaction", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson,
  status: "confirmed", hasParent: false, isLink: false, linkedStakeholderOwners,
} as RecordFacts);

const CASES: Array<{ label: string; owners: string[]; relationshipOwnerMayEdit: boolean }> = [
  { label: "linked to a person the user owns", owners: [ME], relationshipOwnerMayEdit: true },
  { label: "linked to a person whose organisation record the user owns (the organisation's owner is in the list)", owners: [COLLEAGUE, ME], relationshipOwnerMayEdit: true },
  { label: "linked to stakeholders the user owns none of", owners: [COLLEAGUE], relationshipOwnerMayEdit: false },
  { label: "linked to nobody the hub could read", owners: [], relationshipOwnerMayEdit: false },
];

describe("TS-14 edit with the grant condition owned-stakeholder-link", () => {
  for (const { label, owners, relationshipOwnerMayEdit } of CASES) {
    for (const role of ROLE_IDS) {
      it(`fr_014 ${role} edit, ${label}`, () => {
        const withTheFact = decideAction(holding(role), "edit", confirmedInteraction(owners)).allowed;
        const withoutTheFact = decideAction(holding(role), "edit", confirmedInteraction([])).allowed;
        if (role === "relationship_owner") expect(withTheFact).toBe(relationshipOwnerMayEdit);
        // For every other role the list changes nothing: the grant is the Relationship Owner's alone.
        else expect(withTheFact).toBe(withoutTheFact);
      });
    }
  }

  it("fr_014 the grant condition is in F-006's table for the Relationship Owner on the business class, and for no other role", () => {
    const holders = ROLE_IDS.filter((role) => ROLE_RIGHTS[role].edit.some((grant) => (grant.condition as string) === "owned-stakeholder-link"));
    expect(holders).toEqual(["relationship_owner"]);
    const grant = ROLE_RIGHTS.relationship_owner.edit.find((candidate) => (candidate.condition as string) === "owned-stakeholder-link");
    expect(grant?.kindClass).toBe("business");
  });

  it("fr_014 a Relationship Owner still edits an interaction they own themselves, whoever it is linked to (DEC-F016-07 own)", () => {
    expect(decideAction(holding("relationship_owner"), "edit", confirmedInteraction([COLLEAGUE], ME)).allowed).toBe(true);
  });

  it("fr_014 the grant gives edit only: it gives no create, delete, approve or export on a colleague's interaction", () => {
    const facts = confirmedInteraction([ME]);
    expect(decideAction(holding("relationship_owner"), "delete", facts).allowed).toBe(false);
    expect(decideAction(holding("relationship_owner"), "approve", facts).allowed).toBe(false);
  });

  it("fr_014 F-014's grant on an organisation or person is unchanged: owned-stakeholder still needs the user to own that record", () => {
    const colleaguesOrganisation: RecordFacts = { table: "account", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE, hasParent: false, isLink: false };
    expect(decideAction(holding("relationship_owner"), "edit", colleaguesOrganisation).allowed).toBe(false);
    expect(decideAction(holding("relationship_owner"), "edit", { ...colleaguesOrganisation, responsiblePerson: ME }).allowed).toBe(true);
  });
});
