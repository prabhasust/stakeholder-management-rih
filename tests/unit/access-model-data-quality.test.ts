// F-031 T012 (TS-38; FR-002, FR-006; CR-F031-03, approved at G4 on 16 Dec 2026, option 1):
//   - `edit` with the condition `any` is unchanged, so the data steward and the S&E lead may assign a steward and every
//     other role may not (FR-002);
//   - `approve` with the condition `recertify` is held by the data steward alone, on an organisation, a person and a
//     position, verified or not; the S&E lead, an engager, a relationship owner, an approver, an executive, the hub
//     administrator, the compliance reviewer and the support administrator are refused; an issue is never recertified (FR-006);
//   - the records mock's own copy of the right (`mayRecertify`) gives the same answer as the access model.
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_IDS, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import { mayRecertify } from "../../mocks/record-store/role-rights-copy";

const ME = "00000000-0000-4000-8000-00000000f031";
const COLLEAGUE = "00000000-0000-4000-8000-00000000f032";

/** A user holding one role in the network scope only, cleared to restricted, so only the role and the record decide. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted", "retail-facing": "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  };
}

const record = (table: string, extra: Partial<RecordFacts> = {}): RecordFacts => ({
  table, kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE,
  status: "active", hasParent: false, isLink: false, verified: true, ...extra,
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

describe("TS-38 approve with the condition recertify is the data steward's alone (FR-006)", () => {
  const RECERTIFIED_TABLES = ["account", "contact", "srih_position"];
  for (const table of RECERTIFIED_TABLES) {
    for (const verified of [true, false]) {
      for (const role of ROLE_IDS) {
        it(`fr_006 ${role} approving a ${verified ? "verified" : "unverified"} ${table} record: ${role === "data_steward" ? "allowed" : "refused"}`, () => {
          const decision = decideAction(holding(role), "approve", record(table, { verified }));
          expect(decision.allowed).toBe(role === "data_steward");
          if (!decision.allowed) expect(decision).toEqual({ allowed: false, reason: "action_not_allowed", receipt: "action" });
        });
      }
    }
  }

  it("fr_006 an issue is never recertified: nobody may approve it", () => {
    for (const role of ROLE_IDS) expect(decideAction(holding(role), "approve", record("srih_issue")).allowed, role).toBe(false);
  });

  it("fr_006 a recertify right is not an approver's: a position version is still approved by the approver only", () => {
    // F-022 CR-F022-01 B (on the base since the 18 Dec merge): only the approver the position names may approve, so the version
    // names this user as its approver in both cases; the data steward is still refused, the approver allowed.
    expect(decideAction(holding("data_steward"), "approve", record("srih_positionversion", { submittedBy: COLLEAGUE, namedApprover: ME })).allowed).toBe(false);
    expect(decideAction(holding("approver"), "approve", record("srih_positionversion", { submittedBy: COLLEAGUE, namedApprover: ME })).allowed).toBe(true);
  });

  it("fr_006 the data steward is refused outside their scope, receipt scope (the grant is not a way round the ring-fence)", () => {
    const steward = { ...holding("data_steward"), scopes: ["retail-facing"] as UserAccess["scopes"], clearance: { "retail-facing": "restricted" as const } };
    expect(decideAction(steward, "approve", record("account"))).toMatchObject({ allowed: false, receipt: "scope" });
  });

  it("fr_006 the records mock's copy (`mayRecertify`) gives the same answer for every role, table and verified flag", () => {
    for (const table of ["account", "contact", "srih_position", "srih_issue", "srih_interaction"]) {
      for (const role of ROLE_IDS) {
        const decided = decideAction(holding(role), "approve", record(table)).allowed;
        expect(mayRecertify([role], table), `${role} ${table}`).toBe(decided);
      }
    }
  });
});
