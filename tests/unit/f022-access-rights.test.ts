// F-022 T014 (T-APR-03 unit part, T-ENG-01 refusal part; CR-F022-01 A, B, C, H; FR-010, FR-016, FR-033, NFR-003, BRU-04, BRU-05,
// NFR-SEC-A03): the narrowed rights of the access model. Every author is refused an approval whatever roles they hold; the SRIH
// Approver no longer edits an In review version and approves only as the named approver; a Relationship Owner creates neither a
// position nor a version; a version's owner, named approver and position status come from its parent position; a link or an
// issue-interaction write is decided as `edit` on the parent. A return is decided by `decideReturn`, which has no own-draft step.
import { describe, expect, it } from "vitest";
import {
  decideAction, decideChildWrite, decideReturn, ROLE_RIGHTS, type Action, type RecordFacts, type RoleId, type UserAccess,
} from "../../packages/access-model";
import { LOG_ACTION } from "../../services/bff/src/access/access-logging-steps";
import { versionFactsOf } from "../../services/bff/src/access/record-facts";

const ME = "00000000-0000-4000-8000-00000000d001";
const COLLEAGUE = "00000000-0000-4000-8000-00000000d002";
const ROLES: RoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];

function holding(...roles: RoleId[]): UserAccess {
  return { hubUserId: ME, roles, scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [] };
}

function version(changes: Partial<RecordFacts> = {}): RecordFacts {
  return {
    table: "srih_positionversion", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE,
    // The audience of an open version is its owner, its authors and, while In review, the named approver: here the user is in it.
    status: "in-review", hasParent: true, isLink: false, authors: [COLLEAGUE], audience: [ME, COLLEAGUE], namedApprover: ME, positionStatus: "approved", ...changes,
  };
}

function position(changes: Partial<RecordFacts> = {}): RecordFacts {
  return { table: "srih_position", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE, status: "approved", hasParent: false, isLink: false, ...changes };
}

describe("T-APR-03 an author is never the approver (CR-F022-01 A)", () => {
  it.each(ROLES)("fr_016 %s: approve on a version of which the user is an author is refused as own_draft", (role) => {
    const decision = decideAction(holding(role), "approve", version({ authors: [COLLEAGUE, ME] }));
    // A role with no view right on the class is refused before the draft is looked at; every other role gets the own-draft reason.
    expect(decision.allowed).toBe(false);
    if (["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"].includes(role)) {
      expect(decision).toMatchObject({ allowed: false, reason: "own_draft" });
    }
  });

  it("fr_016 the approver who is also an author and is named is still refused, and may return", () => {
    const facts = version({ authors: [ME], namedApprover: ME });
    expect(decideAction(holding("approver"), "approve", facts)).toMatchObject({ allowed: false, reason: "own_draft" });
    expect(decideReturn(holding("approver"), facts).allowed).toBe(true);
  });

  it("fr_016 a user who holds two roles is refused the same", () => {
    expect(decideAction(holding("approver", "se_lead"), "approve", version({ authors: [ME] }))).toMatchObject({ allowed: false, reason: "own_draft" });
  });
});

describe("T-APR-04 the approver right is the named approver's alone (CR-F022-01 B)", () => {
  it("fr_016 the named approver may approve a version of someone else", () => {
    expect(decideAction(holding("approver"), "approve", version({ namedApprover: ME })).allowed).toBe(true);
  });

  it.each([["another person is named", COLLEAGUE], ["nobody is named", undefined]])("fr_016 refused when %s", (_label, named) => {
    expect(decideAction(holding("approver"), "approve", version({ namedApprover: named }))).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });

  it("fr_016 no other role approves a version, named or not", () => {
    for (const role of ROLES.filter((candidate) => candidate !== "approver")) {
      expect(decideAction(holding(role), "approve", version({ namedApprover: ME })).allowed, role).toBe(false);
    }
  });

  it("fr_033 the approver can no longer edit an In review position or version", () => {
    expect(decideAction(holding("approver"), "edit", version({ status: "in-review" })).allowed).toBe(false);
    expect(decideAction(holding("approver"), "edit", position({ status: "in-review" })).allowed).toBe(false);
  });

  it("fr_016 decideReturn asks for the approve right as the named approver, and has no own-draft step", () => {
    expect(decideReturn(holding("approver"), version({ namedApprover: ME, authors: [ME] })).allowed).toBe(true);
    expect(decideReturn(holding("approver"), version({ namedApprover: COLLEAGUE })).allowed).toBe(false);
    expect(decideReturn(holding("engager"), version({ namedApprover: ME })).allowed).toBe(false);
  });

  it("fr_024 a return is logged as the action approve, and no value joins Action, ROLE_RIGHTS or LOG_ACTION", () => {
    const actions: Action[] = ["view", "create", "edit", "approve", "export", "delete"];
    expect(Object.keys(LOG_ACTION).sort()).toEqual([...actions].sort());
    expect(LOG_ACTION.approve).toBe("approve");
    for (const role of ROLES) expect(Object.keys(ROLE_RIGHTS[role]).sort()).toEqual([...actions].sort());
  });
});

describe("T-ENG-01 who may create a position or a version (CR-F022-01 C)", () => {
  it.each(["srih_position", "srih_positionversion"])("fr_010 a Relationship Owner may not create %s", (table) => {
    expect(decideAction(holding("relationship_owner"), "create", position({ table, responsiblePerson: ME }))).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });

  it.each(["se_lead", "data_steward"] as RoleId[])("fr_010 %s may create a position", (role) => {
    expect(decideAction(holding(role), "create", position({ responsiblePerson: COLLEAGUE })).allowed).toBe(true);
  });

  it("fr_010 an Engager may create a position they own, not one owned by a colleague", () => {
    expect(decideAction(holding("engager"), "create", position({ responsiblePerson: ME })).allowed).toBe(true);
    expect(decideAction(holding("engager"), "create", position({ responsiblePerson: COLLEAGUE })).allowed).toBe(false);
  });

  it("fr_010 a Relationship Owner still creates other business records", () => {
    const issue: RecordFacts = { table: "srih_issue", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: ME, hasParent: false, isLink: false };
    expect(decideAction(holding("relationship_owner"), "create", issue).allowed).toBe(true);
  });

  it("fr_010 a user who also holds a role that may create is allowed", () => {
    expect(decideAction(holding("relationship_owner", "se_lead"), "create", position()).allowed).toBe(true);
  });
});

describe("CR-F022-01 H the facts of a child row come from its parent", () => {
  it("fr_033 a version takes its owner, named approver and position status from the position, and keeps its own status", () => {
    const facts = versionFactsOf(
      { scope: "network", sensitivity: "general", status: "in-review", authors: [ME], audience: [ME, COLLEAGUE], responsiblePerson: "not-the-owner" },
      { responsiblePerson: COLLEAGUE, approver: ME, status: "approved", scope: "network", sensitivity: "general" },
    );
    expect(facts).toMatchObject({
      table: "srih_positionversion", responsiblePerson: COLLEAGUE, namedApprover: ME, positionStatus: "approved", status: "in-review",
      authors: [ME], audience: [ME, COLLEAGUE], hasParent: true,
    });
  });

  it("fr_010 an Engager who owns the position may edit its draft version, whoever else is named", () => {
    const draft = versionFactsOf({ scope: "network", sensitivity: "general", status: "draft", authors: [ME], audience: [ME] }, { responsiblePerson: ME, status: "never-approved" });
    expect(decideAction(holding("engager"), "edit", draft).allowed).toBe(true);
    const notOwner = versionFactsOf({ scope: "network", sensitivity: "general", status: "draft", authors: [COLLEAGUE], audience: [ME, COLLEAGUE] }, { responsiblePerson: COLLEAGUE, status: "never-approved" });
    expect(decideAction(holding("engager"), "edit", notOwner).allowed).toBe(false);
  });

  it("fr_002 a link or an issue-interaction write is decided as edit on the parent, or create when the parent is being created", () => {
    const issue: RecordFacts = { table: "srih_issue", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: ME, hasParent: false, isLink: false };
    const colleaguesIssue = { ...issue, responsiblePerson: COLLEAGUE };
    expect(decideChildWrite(holding("engager"), issue, "parent-exists")).toEqual(decideAction(holding("engager"), "edit", issue));
    expect(decideChildWrite(holding("engager"), colleaguesIssue, "parent-exists").allowed).toBe(false);
    expect(decideChildWrite(holding("engager"), issue, "parent-being-created")).toEqual(decideAction(holding("engager"), "create", issue));
  });
});
