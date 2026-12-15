// F-035 T005 (TS-08 unit part; FR-008, FR-012, FR-019, FR-020, FR-026; CR-F035-02). Written first: it fails until T008
// teaches `decideAction` the four activity tables. The facts say who a row names (`actor`, the one who wrote it, and
// `parties`, everyone it names); the decision is F-006's, and no F-035 code tests a role name.
import { describe, expect, it } from "vitest";
import { decideAction, ROLE_IDS, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import { recordDoorFieldsOf } from "../../services/bff/src/records/record-door-fields";

const ME = "00000000-0000-4000-8000-00000000b501";
const COLLEAGUE = "00000000-0000-4000-8000-00000000b502";

/** A user holding this role in the network scope, cleared to restricted, so only the rule under test decides. */
function holding(role: RoleId): UserAccess {
  return {
    hubUserId: ME, roles: [role], scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [],
  };
}

const TABLES = ["srih_activity", "srih_follow", "srih_mention", "srih_notedmark"] as const;
type ActivityTable = (typeof TABLES)[number];

/** The facts of one row of an activity table; `actor` is who wrote it, `parties` everyone it names. */
function row(table: ActivityTable, actor: string | undefined, parties: string[] | undefined): RecordFacts {
  return {
    table, kindClass: "business", scope: "network", sensitivity: "general", hasParent: true, isLink: false,
    ...(actor === undefined ? {} : { actor }), ...(parties === undefined ? {} : { parties }),
  } as RecordFacts;
}

/** The roles that may view the business class; only these may ever write an activity row (CR-F035-02 B). */
const ROLES_THAT_VIEW_BUSINESS: RoleId[] = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];
const PARTY_ONLY_TABLES: ActivityTable[] = ["srih_follow", "srih_mention", "srih_notedmark"];
const decide = (role: RoleId, action: Action, facts: RecordFacts) => decideAction(holding(role), action, facts);

describe("TS-08 create: only a role that may view business records, only as the caller", () => {
  for (const table of TABLES) {
    for (const role of ROLE_IDS) {
      const mayView = ROLES_THAT_VIEW_BUSINESS.includes(role);
      it(`fr_026 ${role} ${mayView ? "creates" : "is refused"} on ${table} as the caller`, () => {
        expect(decide(role, "create", row(table, ME, [ME])).allowed).toBe(mayView);
      });
    }

    it(`fr_008 ${table}: a create that names someone else as the actor is refused for every role`, () => {
      for (const role of ROLE_IDS) expect(decide(role, "create", row(table, COLLEAGUE, [COLLEAGUE, ME])).allowed, role).toBe(false);
    });

    it(`fr_008 ${table}: a create that names no actor is refused for every role (a system entry is written only by the pack)`, () => {
      for (const role of ROLE_IDS) expect(decide(role, "create", row(table, undefined, [ME])).allowed, role).toBe(false);
    });
  }
});

describe("TS-08 edit: only follow and noted-mark, only by the one who wrote the row", () => {
  for (const table of ["srih_follow", "srih_notedmark"] as const) {
    it(`fr_012 ${table}: the actor edits, for every role that may view business records`, () => {
      for (const role of ROLES_THAT_VIEW_BUSINESS) expect(decide(role, "edit", row(table, ME, [ME])).allowed, role).toBe(true);
    });

    it(`fr_020 ${table}: another party to the row cannot edit it`, () => {
      for (const role of ROLE_IDS) expect(decide(role, "edit", row(table, COLLEAGUE, [COLLEAGUE, ME])).allowed, role).toBe(false);
    });
  }

  for (const table of ["srih_activity", "srih_mention"] as const) {
    it(`fr_019 ${table}: edit is refused for every role, the actor and the hub administrator included`, () => {
      for (const role of ROLE_IDS) expect(decide(role, "edit", row(table, ME, [ME])).allowed, role).toBe(false);
    });
  }
});

describe("TS-08 delete is refused on all four tables for every role", () => {
  for (const table of TABLES) {
    it(`fr_019 ${table}: no role deletes a row, the hub administrator included`, () => {
      for (const role of ROLE_IDS) expect(decide(role, "delete", row(table, ME, [ME])).allowed, role).toBe(false);
    });
  }
});

describe("TS-08 a party-only row of someone else does not exist for the caller", () => {
  for (const table of PARTY_ONLY_TABLES) {
    it(`fr_008 ${table}: a non-party's view, edit and delete are all answered as not found`, () => {
      for (const action of ["view", "edit", "delete"] as const) {
        const decision = decide("relationship_owner", action, row(table, COLLEAGUE, [COLLEAGUE]));
        expect(decision.allowed, action).toBe(false);
        if (!decision.allowed) expect(decision.reason, action).toBe("not_found");
      }
    });

    it(`fr_008 ${table}: a row that names no party is nobody's (fail closed)`, () => {
      const decision = decide("relationship_owner", "view", row(table, ME, undefined));
      expect(decision.allowed).toBe(false);
      if (!decision.allowed) expect(decision.reason).toBe("not_found");
    });

    it(`fr_020 ${table}: a party who did not write the row may view it`, () => {
      expect(decide("relationship_owner", "view", row(table, COLLEAGUE, [COLLEAGUE, ME])).allowed).toBe(true);
    });
  }

  it("fr_008 srih_activity is not party-only: a user who can see its record can view the entry", () => {
    expect(decide("relationship_owner", "view", row("srih_activity", COLLEAGUE, undefined)).allowed).toBe(true);
  });
});

describe("TS-08 F-013's generic read doors do not offer the four tables (CR-F035-02 D)", () => {
  it("fr_026 recordDoorFieldsOf is empty for each of them, so the doors refuse the table", () => {
    for (const table of ["activity", "follow", "mention", "noted-mark"]) expect(recordDoorFieldsOf(table), table).toBeUndefined();
  });
});

describe("TS-08 a table with no class grants nothing, and existing owner-only decisions are unchanged", () => {
  it("fr_026 an unknown table with a technical class and no grant is refused for create", () => {
    const facts = { ...row("srih_activity", ME, [ME]), table: "srih_unknownthing", kindClass: "technical" } as RecordFacts;
    for (const role of ROLES_THAT_VIEW_BUSINESS) expect(decide(role, "create", facts).allowed, role).toBe(false);
  });

  it("fr_008 a capture item (owner-only) of another user is still answered as not found", () => {
    const facts = { table: "srih_captureitem", kindClass: "business", scope: "network", sensitivity: "general", hasParent: false, isLink: false, owner: COLLEAGUE } as RecordFacts;
    const decision = decide("relationship_owner", "view", facts);
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) expect(decision.reason).toBe("not_found");
  });

  it("fr_008 a capture item of the caller is still viewable", () => {
    const facts = { table: "srih_captureitem", kindClass: "business", scope: "network", sensitivity: "general", hasParent: false, isLink: false, owner: ME } as RecordFacts;
    expect(decide("relationship_owner", "view", facts).allowed).toBe(true);
  });
});
