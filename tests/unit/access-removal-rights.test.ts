// T004 (TS-24; FR-035; CR-F016-02 part B). Written first: it fails until T008 adds the two removal conditions to
// F-006's rights table. Soft delete is the S&E Lead's right and archive is the Data Steward's, each in scope, read
// from the one table (`ROLE_RIGHTS`), never from a role name in F-016. A restore is decided as `delete` with the
// condition equal to the record's own `removal`. A draft is removed or restored only by its owner. The records
// mock's own copy of the rights agrees.
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_IDS, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import * as mockRights from "../../mocks/record-store/role-rights-copy";
import { factsOf } from "../../services/bff/src/access/record-facts";

const ME = "00000000-0000-4000-8000-00000000e021";
const COLLEAGUE = "00000000-0000-4000-8000-00000000e022";

/** A user holding one role in the network scope only, cleared to restricted, so only the role and the record decide. */
function holding(role: RoleId, scopes: Array<"network" | "retail-facing"> = ["network"]): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes, clearance: { network: "restricted", "retail-facing": "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  };
}

// ASSUMPTION (T004): the kind of removal reaches the decision as one fact. `removalKind` is the removal being asked
// for (`soft-delete` or `archive`); `removal` is the record's own removal, which a restore reads (data-model §1).
const interaction = (changes: Partial<RecordFacts> & { removal?: "archived" | "soft-deleted"; removalKind?: "soft-delete" | "archive" } = {}): RecordFacts => ({
  table: "srih_interaction", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: COLLEAGUE,
  status: "confirmed", hasParent: false, isLink: false, ...changes,
} as RecordFacts);

const KIND_OF_REMOVAL = { archived: "archive", "soft-deleted": "soft-delete" } as const;
const SOFT_DELETE_HOLDERS: RoleId[] = ["se_lead"];
const ARCHIVE_HOLDERS: RoleId[] = ["data_steward"];

describe("TS-24 a removal is decided as delete with the kind's condition", () => {
  for (const role of ROLE_IDS) {
    it(`fr_035 ${role} soft delete is allowed only for the S&E Lead`, () => {
      const decision = decideAction(holding(role), "delete", interaction({ removalKind: "soft-delete" }));
      expect(decision.allowed).toBe(SOFT_DELETE_HOLDERS.includes(role));
    });
    it(`fr_035 ${role} archive is allowed only for the Data Steward`, () => {
      const decision = decideAction(holding(role), "delete", interaction({ removalKind: "archive" }));
      expect(decision.allowed).toBe(ARCHIVE_HOLDERS.includes(role));
    });
  }

  it("fr_035 only in scope: a lead in another scope is refused for both kinds", () => {
    expect(decideAction(holding("se_lead", ["retail-facing"]), "delete", interaction({ removalKind: "soft-delete" })).allowed).toBe(false);
    expect(decideAction(holding("data_steward", ["retail-facing"]), "delete", interaction({ removalKind: "archive" })).allowed).toBe(false);
  });

  it("fr_035 a delete that names no kind is refused for every role (fail closed)", () => {
    for (const role of ROLE_IDS) expect(decideAction(holding(role), "delete", interaction()).allowed, role).toBe(false);
  });

  it("fr_035 the kind is only for an interaction: the S&E Lead's soft delete is not a right on an organisation", () => {
    const organisation: RecordFacts = { ...interaction({ removalKind: "soft-delete" }), table: "account", status: undefined };
    expect(decideAction(holding("se_lead"), "delete", organisation).allowed).toBe(true); // F-006's own delete, unchanged
    expect(decideAction(holding("engager"), "delete", organisation).allowed).toBe(false);
  });
});

describe("TS-24 a restore is decided as delete with the condition equal to the record's removal", () => {
  for (const removal of ["soft-deleted", "archived"] as const) {
    for (const role of ROLE_IDS) {
      it(`fr_035 ${role} restoring a ${removal} interaction`, () => {
        const holders = removal === "soft-deleted" ? SOFT_DELETE_HOLDERS : ARCHIVE_HOLDERS;
        expect(decideAction(holding(role), "delete", interaction({ removal })).allowed).toBe(holders.includes(role));
      });
    }
  }

  it("fr_035 the other kind's right does not restore: the Data Steward cannot restore a soft delete, nor the Lead an archive", () => {
    expect(decideAction(holding("data_steward"), "delete", interaction({ removal: "soft-deleted" })).allowed).toBe(false);
    expect(decideAction(holding("se_lead"), "delete", interaction({ removal: "archived" })).allowed).toBe(false);
  });
});

describe("TS-24 a draft is removed or restored only by its owner", () => {
  it("fr_035 the owner who holds the right may remove their own draft", () => {
    expect(decideAction(holding("se_lead"), "delete", interaction({ status: "draft", responsiblePerson: ME, removalKind: "soft-delete" })).allowed).toBe(true);
    expect(decideAction(holding("data_steward"), "delete", interaction({ status: "draft", responsiblePerson: ME, removalKind: "archive" })).allowed).toBe(true);
  });

  it("fr_035 another holder of the right does not remove or restore a colleague's draft, and is told it is missing", () => {
    for (const facts of [interaction({ status: "draft", removalKind: "soft-delete" }), interaction({ status: "draft", removal: "soft-deleted" })]) {
      expect(decideAction(holding("se_lead"), "delete", facts)).toMatchObject({ allowed: false, reason: "not_found" });
    }
  });

  it("fr_035 a draft's owner without the right is refused", () => {
    expect(decideAction(holding("engager"), "delete", interaction({ status: "draft", responsiblePerson: ME, removalKind: "soft-delete" })).allowed).toBe(false);
  });
});

describe("TS-24 the facts a decision reads come from the stored row", () => {
  it("fr_035 factsOf carries the interaction's removal", () => {
    const facts = factsOf("interaction", { scope: "network", sensitivity: "general", responsiblePerson: ME, status: "confirmed", removal: "archived", state: "archived" });
    expect((facts as RecordFacts & { removal?: string }).removal).toBe("archived");
  });
});

describe("TS-24 the records mock's copy of the rights agrees", () => {
  // ASSUMPTION (T004): the copy exports `mayRemoveInteraction(roles, kind)`, as it exports
  // `mayConfirmUnverifiedStakeholder` for F-014; T008 adds it.
  const mayRemove = (mockRights as unknown as { mayRemoveInteraction?: (roles: readonly string[], kind: string) => boolean }).mayRemoveInteraction;

  it("sim_mck_16 mayRemoveInteraction exists in role-rights-copy.ts", () => {
    expect(typeof mayRemove).toBe("function");
  });

  for (const role of ROLE_IDS) {
    for (const removal of ["soft-deleted", "archived"] as const) {
      it(`sim_mck_16 ${role} ${removal}: the mock's copy gives the decision F-006 gives`, () => {
        const decided = decideAction(holding(role), "delete", interaction({ removal })).allowed;
        expect(mayRemove?.([role], KIND_OF_REMOVAL[removal])).toBe(decided);
      });
    }
  }
});
