// F-024 T008 (FR-001, FR-019, FR-022; FS-ACC-01, FS-ACC-02; BRU-010; CR-F024-02 B): documents use F-006's grants as they
// are, and add none. `create` is open to Engager, Relationship Owner, S&E Lead and Data Steward and refused to Approver
// and Executive; `delete` with the kind `soft-delete` is the S&E Lead's alone and with the kind `archive` the Data
// Steward's alone; the two new tables are class business; a table with no class grants nothing (fail closed, P7).
import { describe, expect, it } from "vitest";
import { decideAction, type RecordFacts } from "../../packages/access-model/decide-action";
import { kindClassOf } from "../../packages/access-model/kind-classes";
import { ROLE_RIGHTS } from "../../packages/access-model/role-rights";
import type { UserAccess } from "../../packages/access-model/user-access";
import { mayRemoveDocument } from "../../services/bff/src/documents/removal-rights";
import type { Action, RoleId } from "../../packages/access-model/vocabulary";

const USER_ID = "00000000-0000-4000-8000-000000000001";
const userWith = (role: RoleId): UserAccess => ({
  hubUserId: USER_ID, roles: [role], scopes: ["network"], clearance: { network: "restricted" },
  holdsColumnProfile: false, hubWideClearance: "restricted", hiddenFields: [],
});

const document = (overrides: Partial<RecordFacts> = {}): RecordFacts => ({
  table: "srih_document", kindClass: "business", scope: "network", sensitivity: "general", hasParent: false, isLink: false,
  responsiblePerson: USER_ID, ...overrides,
});

const rolesAllowed = (action: Action, facts: RecordFacts): RoleId[] =>
  (Object.keys(ROLE_RIGHTS) as RoleId[]).filter((role) => decideAction(userWith(role), action, facts).allowed);

describe("CR-F024-02 documents are decided by F-006's grants", () => {
  it("fr_001 create is allowed to Engager, Relationship Owner, S&E Lead and Data Steward, and to no one else", () => {
    expect(rolesAllowed("create", document()).sort()).toEqual(["data_steward", "engager", "relationship_owner", "se_lead"]);
  });

  it("fs_acc_02 Approver and Executive are refused create with action_not_allowed", () => {
    for (const role of ["approver", "executive"] as const) {
      expect(decideAction(userWith(role), "create", document())).toMatchObject({ allowed: false, reason: "action_not_allowed" });
    }
  });

  it("fr_019 edit follows F-006: an Engager edits only a document they are responsible for", () => {
    expect(decideAction(userWith("engager"), "edit", document()).allowed).toBe(true);
    expect(decideAction(userWith("engager"), "edit", document({ responsiblePerson: "00000000-0000-4000-8000-000000000002" })).allowed).toBe(false);
    expect(decideAction(userWith("executive"), "edit", document()).allowed).toBe(false);
  });

  it("bru_010 F-006 gives delete on a document to the S&E Lead and the Data Steward, whatever kind is named: F-006 is not changed", () => {
    expect(rolesAllowed("delete", document({ removalKind: "soft-delete" })).sort()).toEqual(["data_steward", "se_lead"]);
    expect(rolesAllowed("delete", document({ removalKind: "archive" })).sort()).toEqual(["data_steward", "se_lead"]);
  });

  // F-024 narrows that on its own side (ADR-F024-01), with no new grant: the kind picks the one role.
  const mayRemoveAs = (role: RoleId, kind: "soft-delete" | "archive" | undefined): boolean => mayRemoveDocument(userWith(role), kind, document());

  it("bru_010 delete with the kind soft-delete is the S&E Lead's alone", () => {
    const allowed = (Object.keys(ROLE_RIGHTS) as RoleId[]).filter((role) => mayRemoveAs(role, "soft-delete"));
    expect(allowed).toEqual(["se_lead"]);
  });

  it("bru_010 delete with the kind archive is the Data Steward's alone", () => {
    const allowed = (Object.keys(ROLE_RIGHTS) as RoleId[]).filter((role) => mayRemoveAs(role, "archive"));
    expect(allowed).toEqual(["data_steward"]);
  });

  it("bru_010 delete with no kind named is refused to every role (fail closed)", () => {
    expect((Object.keys(ROLE_RIGHTS) as RoleId[]).filter((role) => mayRemoveAs(role, undefined))).toEqual([]);
  });

  it("bru_010 a user outside the document's scope is refused whatever the kind", () => {
    const outside: UserAccess = { ...userWith("se_lead"), scopes: ["retail-facing"], clearance: { "retail-facing": "restricted" } };
    expect(mayRemoveDocument(outside, "soft-delete", document())).toBe(false);
  });

  it("fr_022 the two new tables are class business", () => {
    for (const table of ["srih_documentlink", "srih_documenthistory"]) expect(kindClassOf(table), table).toBe("business");
  });

  it("fr_022 a table with no class grants nothing", () => {
    expect(kindClassOf("srih_not_a_table")).toBeUndefined();
  });

  it("fr_019 no grant of F-006 names the document tables: the rights table is the same one every business record uses", () => {
    const conditions = Object.values(ROLE_RIGHTS).flatMap((rights) => Object.values(rights).flat()).map((grant) => grant.condition);
    expect(conditions.every((condition) => typeof condition === "string")).toBe(true);
    expect(conditions).not.toContain("document");
  });
});
