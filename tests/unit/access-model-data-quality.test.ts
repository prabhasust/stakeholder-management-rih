// F-031 T012 (TS-38; FR-002, FR-006; CR-F031-03), the part that can stand today: `edit` with the condition `any` is
// unchanged, so the data steward and the S&E lead may assign a steward and every other role may not.
//
// NOT HERE, ON PURPOSE: the `approve` + `recertify` cases (data steward alone). CR-F031-03 conflicts with earlier
// features' tests (F-014 TS-28 "approve is refused for every role on a verified person or organisation", F-006's
// independent answer key `data/synthetic/access-answer-key.ts` and its matrix tests). See implementation-notes.md,
// "Stopped: T013". They are written when a person decides how that conflict is closed.
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_IDS, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

const ME = "00000000-0000-4000-8000-00000000f031";

/** A user holding one role in the network scope only, cleared to restricted, so only the role and the record decide. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted", "retail-facing": "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  };
}

const record = (table: string): RecordFacts => ({
  table, kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: undefined,
  status: "active", hasParent: false, isLink: false, verified: true,
});

describe("TS-38 edit with the condition any is unchanged (FR-002: assign a steward)", () => {
  const ALLOWED = ["data_steward", "se_lead"];
  for (const table of ["account", "contact", "srih_issue", "srih_position"]) {
    for (const role of ROLE_IDS) {
      it(`fr_002 ${role} editing a ${table} record: ${ALLOWED.includes(role) ? "allowed" : "refused"}`, () => {
        expect(decideAction(holding(role), "edit", record(table)).allowed).toBe(ALLOWED.includes(role));
      });
    }
  }
});
