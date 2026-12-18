// T036 (T-ACT-01, T-ACT-03 unit parts; AM-01 to AM-04; FR-003 to FR-006, FS-ACC-02, FS-DM-08, BRU-05, BRU-10,
// NFR-SEC-A03): decideAction against every cell of the role-rights table (data-model section 3). A filled cell has an
// allowed case and a refused case; a blank cell has a refused case. Store table names are those of kindClassOf.
import { describe, expect, it } from "vitest";
import { decideAction, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

const ME = "00000000-0000-4000-8000-00000000d001";
const COLLEAGUE = "00000000-0000-4000-8000-00000000d002";

/** A user holding these roles, in the network scope and cleared to restricted, so only the role decides. */
function holding(...roles: RoleId[]): UserAccess {
  return {
    hubUserId: ME, roles, scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [],
  };
}

function facts(table: string, kindClass: RecordFacts["kindClass"], changes: Partial<RecordFacts> = {}): RecordFacts {
  const hubWide = kindClass !== "business";
  return {
    table, kindClass, scope: hubWide ? "hub-wide" : "network", sensitivity: "general",
    responsiblePerson: COLLEAGUE, hasParent: false, isLink: false, ...changes,
  };
}

const colleagues = facts("srih_interaction", "business");
const own = facts("srih_interaction", "business", { responsiblePerson: ME });
const ownedOrganisation = facts("account", "business", { responsiblePerson: ME });
const colleaguesOrganisation = facts("account", "business");
const positionInReview = facts("srih_position", "business", { status: "in-review" });
// F-022 CR-F022-01 A and B: a version names its authors and, from its parent position, the approver.
// F-022 CR-F022-01 D: an In review version is seen by its audience, which holds its owner, its authors and the named approver.
const versionByColleague = facts("srih_positionversion", "business", { status: "in-review", authors: [COLLEAGUE], audience: [ME, COLLEAGUE], namedApprover: ME, hasParent: true });
const versionByMe = facts("srih_positionversion", "business", { status: "in-review", authors: [ME], audience: [ME], namedApprover: ME, hasParent: true });
const topic = facts("srih_topic", "configuration");
const logEntry = facts("srih_accesslogentry", "report");
const runHistory = facts("operations-run-history", "technical");

// role, action, a record the role may act on (or null for a blank cell), a record it may not.
const CELLS: Array<[RoleId, Action, RecordFacts | null, RecordFacts]> = [
  ["engager", "view", colleagues, logEntry],
  ["engager", "create", own, colleagues],
  ["engager", "edit", own, colleagues],
  ["engager", "approve", null, versionByColleague],
  // F-033 CR-F033-02 E: an engager's export is from "own saved view"; none exists until F-027, so the cell is now blank.
  ["engager", "export", null, own],
  ["engager", "delete", null, own],
  ["relationship_owner", "view", colleagues, logEntry],
  ["relationship_owner", "create", colleagues, topic],
  ["relationship_owner", "edit", ownedOrganisation, colleaguesOrganisation],
  ["relationship_owner", "approve", null, versionByColleague],
  ["relationship_owner", "export", colleagues, logEntry],
  ["relationship_owner", "delete", null, own],
  ["se_lead", "view", colleagues, logEntry],
  ["se_lead", "create", colleagues, topic],
  ["se_lead", "edit", colleagues, topic],
  ["se_lead", "approve", null, versionByColleague],
  ["se_lead", "export", colleagues, logEntry],
  // F-016 CR-F016-02 B: a delete of an interaction now names its kind (access-removal-rights.test.ts), so the cell
  // is shown on an organisation, where the grant is unchanged.
  ["se_lead", "delete", colleaguesOrganisation, topic],
  ["approver", "view", colleagues, logEntry],
  ["approver", "create", null, colleagues],
  ["approver", "edit", null, positionInReview], // F-022 CR-F022-01 B: the approver no longer edits an In review position
  ["approver", "approve", versionByColleague, positionInReview],
  ["approver", "export", colleagues, logEntry],
  ["approver", "delete", null, colleagues],
  ["data_steward", "view", colleagues, logEntry],
  ["data_steward", "create", colleagues, topic],
  ["data_steward", "edit", colleagues, topic],
  ["data_steward", "approve", null, versionByColleague],
  ["data_steward", "export", colleagues, logEntry],
  ["data_steward", "delete", colleaguesOrganisation, topic],
  ["executive", "view", colleagues, logEntry],
  ["executive", "create", null, colleagues],
  ["executive", "edit", null, colleagues],
  ["executive", "approve", null, versionByColleague],
  ["executive", "export", colleagues, logEntry],
  ["executive", "delete", null, colleagues],
  ["hub_administrator", "view", topic, colleagues],
  ["hub_administrator", "create", topic, colleagues],
  ["hub_administrator", "edit", topic, colleagues],
  ["hub_administrator", "approve", null, versionByColleague],
  ["hub_administrator", "export", topic, colleagues],
  ["hub_administrator", "delete", topic, colleagues],
  ["compliance_reviewer", "view", logEntry, colleagues],
  ["compliance_reviewer", "create", null, logEntry],
  ["compliance_reviewer", "edit", null, logEntry],
  ["compliance_reviewer", "approve", null, versionByColleague],
  ["compliance_reviewer", "export", logEntry, colleagues],
  ["compliance_reviewer", "delete", null, logEntry],
  ["support_admin", "view", runHistory, colleagues],
  ["support_admin", "create", null, runHistory],
  ["support_admin", "edit", runHistory, topic],
  ["support_admin", "approve", null, versionByColleague],
  ["support_admin", "export", null, runHistory],
  ["support_admin", "delete", null, runHistory],
];

describe("T-ACT-01 every cell of the role-rights table (AM-02, FR-004)", () => {
  it.each(CELLS.filter(([, , allowed]) => allowed !== null))("fr_004 %s may %s", (role, action, allowed) => {
    expect(decideAction(holding(role), action, allowed as RecordFacts).allowed).toBe(true);
  });

  it.each(CELLS)("fr_004 %s is refused %s on the record outside its right", (role, action, _allowed, refused) => {
    expect(decideAction(holding(role), action, refused)).toMatchObject({ allowed: false, receipt: expect.stringMatching(/^(action|scope)$/) });
  });

  it("fr_006 every role holder may view a reference value", () => {
    for (const role of ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"] as const) {
      expect(decideAction(holding(role), "view", topic).allowed, role).toBe(true);
    }
  });
});

describe("only the actions a role is given (FR-003)", () => {
  it("fr_003 a role given only view on configuration is refused every other action on it", () => {
    for (const action of ["create", "edit", "approve", "export", "delete"] as const) {
      expect(decideAction(holding("engager"), action, topic), action).toMatchObject({ allowed: false, reason: "action_not_allowed", receipt: "action" });
    }
  });

  it("fr_006 the hub administrator, compliance reviewer and support administrator are refused every business action", () => {
    for (const role of ["hub_administrator", "compliance_reviewer", "support_admin"] as const) {
      for (const action of ["view", "create", "edit", "approve", "export", "delete"] as const) {
        expect(decideAction(holding(role), action, own), `${role} ${action}`).toMatchObject({ allowed: false, reason: "action_not_allowed", receipt: "action" });
      }
    }
  });

  it("bru_10 delete is archive: granted to the S&E lead on a business record", () => {
    expect(decideAction(holding("se_lead"), "delete", colleaguesOrganisation).allowed).toBe(true);
  });
});

describe("the union of roles (P-01)", () => {
  it("fr_004 two roles grant either's right", () => {
    const both = holding("engager", "approver");
    expect(decideAction(both, "edit", own).allowed).toBe(true);
    expect(decideAction(both, "approve", versionByColleague).allowed).toBe(true);
    expect(decideAction(both, "edit", colleagues)).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });
});

describe("AM-03 own draft (FR-005, BRU-05)", () => {
  it("fr_005 an approver is refused approving their own draft, whatever other roles they hold", () => {
    expect(decideAction(holding("approver"), "approve", versionByMe)).toMatchObject({ allowed: false, reason: "own_draft", receipt: "action" });
    expect(decideAction(holding("approver", "se_lead", "data_steward"), "approve", versionByMe)).toMatchObject({ allowed: false, reason: "own_draft", receipt: "action" });
  });

  it("fr_005 the other approver may approve it", () => {
    expect(decideAction(holding("approver"), "approve", versionByColleague).allowed).toBe(true);
  });
});

describe("AM-01 no role (FR-002)", () => {
  it("fr_002 a user with no role is refused every action with receipt role, before the record is looked at", () => {
    for (const action of ["view", "create", "edit", "approve", "export", "delete"] as const) {
      expect(decideAction(holding(), action, topic), action).toMatchObject({ allowed: false, reason: "no_role", receipt: "role" });
    }
  });
});

describe("AM-04 a record the user may not see (R-13)", () => {
  it("fr_008 a record in another scope is out_of_scope, receipt scope", () => {
    expect(decideAction(holding("se_lead"), "view", facts("srih_interaction", "business", { scope: "retail-facing" })))
      .toEqual({ allowed: false, reason: "out_of_scope", receipt: "scope" });
  });

  it("fr_009 a record above the user's clearance is below_clearance, receipt scope", () => {
    const cleared = { ...holding("se_lead"), clearance: { network: "sensitive" as const }, hubWideClearance: "sensitive" as const };
    expect(decideAction(cleared, "view", facts("srih_interaction", "business", { sensitivity: "restricted" })))
      .toEqual({ allowed: false, reason: "below_clearance", receipt: "scope" });
  });

  it("fr_008 a record with no scope is refused with receipt scope", () => {
    expect(decideAction(holding("se_lead"), "view", facts("srih_interaction", "business", { scope: undefined })))
      .toMatchObject({ allowed: false, receipt: "scope" });
  });
});
