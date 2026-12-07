// T005 (TS-14 unit part; FR-011, FR-023, FS-REG-05, FS-ACC-01, FS-ACC-02; CR-F014-04): an internal person is owned by
// the directory. No role may create, edit or delete one in the hub: each is refused `directory_owned`, receipt
// `action`. Every business role may still view one at `general` in `hub-wide`. The records mock's copy of the rights
// gives the same answers, and the BFF reads `personType` from a stored row and from a proposed create.
import { describe, expect, it } from "vitest";
import {
  decideAction, ROLE_IDS, ROLE_RIGHTS, type Action, type RecordFacts, type RoleId, type UserAccess,
} from "../../packages/access-model";
import { refusesDirectoryOwnedChange } from "../../mocks/record-store/role-rights-copy";
import { factsOf } from "../../services/bff/src/access/record-facts";
import type { RingFencingSurface } from "../security/ring-fencing-surfaces";

const ME = "00000000-0000-4000-8000-00000000e001";
const CHANGES: Action[] = ["create", "edit", "delete"];
const BUSINESS_VIEWERS: RoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];

/** A user holding one role in both team scopes, cleared to restricted, so only the role and the person type decide. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  };
}

function personFacts(personType: "internal" | "external", responsiblePerson = ME): RecordFacts {
  return {
    table: "contact", kindClass: "business", scope: "hub-wide", sensitivity: "general", responsiblePerson,
    hasParent: false, isLink: false, personType,
  };
}

describe("TS-14 no role creates, edits or deletes an internal person", () => {
  it("fr_023 every role in ROLE_RIGHTS is refused directory_owned, receipt action, for create, edit and delete", () => {
    expect(Object.keys(ROLE_RIGHTS).sort()).toEqual([...ROLE_IDS].sort());
    for (const role of ROLE_IDS) {
      for (const action of CHANGES) {
        const decision = decideAction(holding(role), action, personFacts("internal"));
        expect(decision, `${role} ${action}`).toEqual({ allowed: false, reason: "directory_owned", receipt: "action" });
      }
    }
  });

  it("fs_reg_05 every business role may view an internal person at general in hub-wide", () => {
    for (const role of BUSINESS_VIEWERS) expect(decideAction(holding(role), "view", personFacts("internal")).allowed, role).toBe(true);
  });

  it("fr_011 an external person is decided as before: the rule names the internal person only", () => {
    const owner = decideAction(holding("relationship_owner"), "edit", personFacts("external"));
    expect(owner.allowed).toBe(true);
  });

  it("fs_acc_02 the records mock's copy of the rights gives the same answers", () => {
    for (const role of ROLE_IDS) {
      for (const action of [...CHANGES, "view"] as Action[]) {
        for (const personType of ["internal", "external"] as const) {
          const decision = decideAction(holding(role), action, personFacts(personType));
          const refusedAsDirectoryOwned = !decision.allowed && decision.reason === "directory_owned";
          expect(refusesDirectoryOwnedChange(action, personType), `${role} ${action} ${personType}`).toBe(refusedAsDirectoryOwned);
        }
      }
    }
  });
});

describe("TS-14 the BFF reads personType for the decision", () => {
  it("fr_023 factsOf reads personType from a stored row and from a proposed create", () => {
    const stored = { id: "00000000-0000-4000-8000-00000000e002", version: 'W/"1"', scope: "hub-wide", sensitivity: "general", personType: "internal" };
    expect(factsOf("person", stored).personType).toBe("internal");
    const proposed = { familyName: "Synthetic", personType: "internal", scope: "hub-wide", sensitivity: "general" };
    expect(factsOf("person", proposed).personType).toBe("internal");
    expect(factsOf("organisation", { scope: "network", sensitivity: "general" }).personType).toBeUndefined();
  });

  it("fr_023 a proposed create of an internal person is refused for every role", () => {
    const proposed = factsOf("person", { familyName: "Synthetic", personType: "internal", scope: "hub-wide", sensitivity: "general", responsiblePerson: ME });
    for (const role of ROLE_IDS) expect(decideAction(holding(role), "create", proposed).allowed, role).toBe(false);
  });
});

describe("TS-14 the ring-fencing pack accepts F-014's surfaces", () => {
  it("fr_011 a surface built by F-014 is a RingFencingSurface", () => {
    const surface: RingFencingSurface = { id: "register-person-page", roleRule: "as F-006 read", builtBy: "F-014", checkedBy: "tests/security/register-ring-fencing.test.ts" };
    expect(surface.builtBy).toBe("F-014");
  });
});
