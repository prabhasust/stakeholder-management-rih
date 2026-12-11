// T004 (TS-24; FR-010, FR-029, FR-031, FS-ACC-01, FS-ACC-02, US1-s13): decideAction for the F-033 records, over every
// role of FS section 2.2 (CR-F033-02 parts A, B, C and E). Each case says what a caller observes: allowed, or refused.
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_IDS, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

const ME = "00000000-0000-4000-8000-00000000f033";
const COLLEAGUE = "00000000-0000-4000-8000-00000000f034";

/** A user holding this role, in the network scope and cleared to restricted, so only the role decides. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [],
  };
}

function facts(table: string, changes: Partial<RecordFacts> = {}): RecordFacts {
  return { table, kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE, hasParent: false, isLink: false, ...changes };
}

const batch = facts("srih_migrationbatch");
const row = facts("srih_migrationrow", { hasParent: true });
const session = facts("srih_knowledgesession");
const proposal = (participant: string | undefined) => facts("srih_sessionproposal", { hasParent: true, participant });
const interaction = facts("srih_interaction");

const allowed = (role: RoleId, action: Action, record: RecordFacts): boolean => decideAction(holding(role), action, record).allowed;

describe("TS-24 migration rights (condition `migration`, data steward only)", () => {
  for (const action of ["create", "edit", "approve"] as const) {
    for (const record of [batch, row]) {
      it(`data_steward may ${action} a ${record.table}`, () => {
        expect(allowed("data_steward", action, record)).toBe(true);
      });
      const others = ROLE_IDS.filter((role) => role !== "data_steward");
      it.each(others)(`%s may not ${action} a ${record.table}`, (role) => {
        expect(allowed(role, action, record)).toBe(false);
      });
    }
  }

  it("every role that may view business records may still view a batch and a row", () => {
    expect(allowed("data_steward", "view", batch)).toBe(true);
    expect(allowed("se_lead", "view", row)).toBe(true);
  });

  it("the data steward is not given more on other records by this condition", () => {
    expect(allowed("data_steward", "approve", interaction)).toBe(false);
  });
});

describe("TS-24 knowledge session rights (condition `knowledge-session`)", () => {
  it.each(["data_steward", "se_lead"] as const)("%s may create a session", (role) => {
    expect(allowed(role, "create", session)).toBe(true);
  });
  it.each(ROLE_IDS.filter((role) => role !== "data_steward" && role !== "se_lead"))("%s may not create a session", (role) => {
    expect(allowed(role, "create", session)).toBe(false);
  });
  it("only the data steward holds the spot-check (approve)", () => {
    expect(allowed("data_steward", "approve", session)).toBe(true);
    for (const role of ROLE_IDS.filter((each) => each !== "data_steward")) expect(allowed(role, "approve", session)).toBe(false);
  });
});

describe("TS-24 session participant rights (condition `session-participant`)", () => {
  it("the participant may edit (decide) their proposal", () => {
    expect(allowed("engager", "edit", proposal(ME))).toBe(true);
  });
  it("a user who is not the participant may not, whatever the role", () => {
    for (const role of ROLE_IDS) expect(allowed(role, "edit", proposal(COLLEAGUE))).toBe(false);
  });
  it("a proposal whose participant is not known grants nothing (fail closed)", () => {
    expect(allowed("data_steward", "edit", proposal(undefined))).toBe(false);
  });
});

describe("TS-24 export rights (CR-F033-02 part E)", () => {
  const exportable = facts("srih_interaction", { responsiblePerson: ME });

  it("an engager's export is refused: no saved view exists until F-027", () => {
    expect(allowed("engager", "export", exportable)).toBe(false);
  });
  it.each(["relationship_owner", "se_lead", "approver", "data_steward", "executive"] as const)("%s may export a business list", (role) => {
    expect(allowed(role, "export", exportable)).toBe(true);
  });
  it("the compliance reviewer may export a report", () => {
    expect(allowed("compliance_reviewer", "export", facts("srih_accesslogentry", { kindClass: "report", scope: "hub-wide" }))).toBe(true);
  });
  it.each(["hub_administrator", "support_admin"] as const)("%s's export of a business list is refused", (role) => {
    expect(allowed(role, "export", exportable)).toBe(false);
  });
});
