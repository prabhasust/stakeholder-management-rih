// F-022 T014 (T-APR-04, T-CON-03 access side; CR-F022-01 A, B, C; NFR-SEC-A03, BRU-05): every role against every action on a position
// and on a version, in the states the library has, with the expected answer written out here (not read from the role table), so a
// change of a right shows up as a failing line. The user is in scope and cleared, so only the role and the facts decide.
import { describe, expect, it } from "vitest";
import { decideAction, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";

const ME = "00000000-0000-4000-8000-00000000d001";
const COLLEAGUE = "00000000-0000-4000-8000-00000000d002";

const user = (role: RoleId): UserAccess => ({ hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [] });

const position = (owner: string): RecordFacts => ({ table: "srih_position", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: owner, status: "approved", hasParent: false, isLink: false });
const version = (owner: string, status: string, named?: string, authors: string[] = [COLLEAGUE]): RecordFacts => ({
  table: "srih_positionversion", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: owner, status, hasParent: true, isLink: false,
  namedApprover: named, authors, positionStatus: "approved",
  // The user is in the open version's audience in every case: this matrix is about the role, the audience step has its own tests.
  audience: [ME, COLLEAGUE],
});

type Case = [string, RoleId, Action, RecordFacts, boolean];

const CASES: Case[] = [
  // view: every role that sees business records
  ...(["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"] as RoleId[]).map((role): Case => [`${role} views a position`, role, "view", position(COLLEAGUE), true]),
  // create a position
  ["engager creates a position they own", "engager", "create", position(ME), true],
  ["engager creates a position for a colleague", "engager", "create", position(COLLEAGUE), false],
  ["relationship owner creates a position", "relationship_owner", "create", position(ME), false],
  ["se lead creates a position", "se_lead", "create", position(COLLEAGUE), true],
  ["data steward creates a position", "data_steward", "create", position(COLLEAGUE), true],
  ["approver creates a position", "approver", "create", position(ME), false],
  ["executive creates a position", "executive", "create", position(ME), false],
  // edit a draft version on a position the user owns, and on a colleague's
  ["engager edits a draft on their own position", "engager", "edit", version(ME, "draft"), true],
  ["engager edits a draft on a colleague's position", "engager", "edit", version(COLLEAGUE, "draft"), false],
  ["se lead edits a draft", "se_lead", "edit", version(COLLEAGUE, "draft"), true],
  ["data steward edits a draft", "data_steward", "edit", version(COLLEAGUE, "draft"), true],
  ["approver edits a draft", "approver", "edit", version(COLLEAGUE, "draft"), false],
  ["approver edits an In review version", "approver", "edit", version(COLLEAGUE, "in-review", ME), false],
  ["relationship owner edits a draft on a position they own", "relationship_owner", "edit", version(ME, "draft"), false],
  ["executive edits a draft", "executive", "edit", version(COLLEAGUE, "draft"), false],
  // approve
  ["named approver approves", "approver", "approve", version(COLLEAGUE, "in-review", ME), true],
  ["approver not named approves", "approver", "approve", version(COLLEAGUE, "in-review", COLLEAGUE), false],
  ["approver with nobody named approves", "approver", "approve", version(COLLEAGUE, "in-review"), false],
  ["named approver who is an author approves", "approver", "approve", version(COLLEAGUE, "in-review", ME, [ME]), false],
  ["se lead approves a version", "se_lead", "approve", version(COLLEAGUE, "in-review", ME), false],
  ["data steward approves a version", "data_steward", "approve", version(COLLEAGUE, "in-review", ME), false],
  ["engager approves a version", "engager", "approve", version(COLLEAGUE, "in-review", ME), false],
  // delete: no F-022 door deletes a position or a version, and the store refuses a delete (RS-39). The S&E Lead and the Data Steward
  // keep F-006's generic delete grants on business records (soft delete and archive); no position door uses them, so they are not listed.
  ...(["engager", "relationship_owner", "approver", "executive"] as RoleId[]).map((role): Case => [`${role} deletes a version`, role, "delete", version(ME, "draft", undefined, [ME]), false]),
  // the roles that hold no business right
  ...(["hub_administrator", "compliance_reviewer", "support_admin"] as RoleId[]).map((role): Case => [`${role} views a position`, role, "view", position(COLLEAGUE), false]),
];

describe("T-APR-04 role matrix on positions and versions", () => {
  it.each(CASES)("fr_016 %s", (_label, role, action, record, expected) => {
    expect(decideAction(user(role), action, record).allowed).toBe(expected);
  });
});
