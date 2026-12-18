// F-021 T011 (FR-005, FS-DM-08, DEC-F021-07; CR-F021-08). Written first: it fails until T012 moves F-023's owner rule to
// `services/bff/src/access/may-own.ts` as `mayOwnRecord`. A person may be named the owner of a record only if they may
// open it and, as its owner, change it. Both answers are F-006's decisions on that person's own access, so no role is
// named in the rule; this test names roles only to say what F-006's table gives them for a commitment.
import { describe, expect, it } from "vitest";
import type { RecordFacts, RoleId, UserAccess } from "../../packages/access-model";
import { mayOwnRecord } from "../../services/bff/src/access/may-own";
import { mayOwnRisk } from "../../services/bff/src/risks/risk-owner";

const NAMED = "00000000-0000-4000-8000-00000000e041";

/** The named person: the roles given, the network scope, cleared as the case needs. */
function person(roles: RoleId[], overrides: Partial<UserAccess> = {}): UserAccess {
  return {
    hubUserId: NAMED, roles, scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true,
    hubWideClearance: "restricted", hiddenFields: [], ...overrides,
  };
}

/** A commitment with the named person as its responsible person, the facts F-021 asks the rule about. */
const commitment = (overrides: Partial<RecordFacts> = {}): RecordFacts => ({
  table: "srih_commitment", kindClass: "business", scope: "network", sensitivity: "general", responsiblePerson: NAMED,
  status: "open", hasParent: false, isLink: false, ...overrides,
});

describe("CR-F021-08 mayOwnRecord on a commitment", () => {
  it.each<[string, RoleId[]]>([
    ["an Engager", ["engager"]],
    ["a Relationship Owner who is also an Engager", ["relationship_owner", "engager"]],
    ["an S&E Lead", ["se_lead"]],
    ["a Data Steward", ["data_steward"]],
  ])("fr_005 %s may be the owner", (_name, roles) => {
    expect(mayOwnRecord(person(roles), commitment())).toBe(true);
  });

  it.each<[string, RoleId[]]>([
    ["only an Executive", ["executive"]],
    ["only an Approver", ["approver"]],
    ["only a Relationship Owner (DEC-F021-07: no commitment edit right)", ["relationship_owner"]],
    ["a user with no role", []],
  ])("fr_005 %s may not be the owner", (_name, roles) => {
    expect(mayOwnRecord(person(roles), commitment())).toBe(false);
  });

  it("fr_005 a person who may not open the commitment may not own it, whatever their role", () => {
    expect(mayOwnRecord(person(["se_lead"], { scopes: ["retail-facing"], clearance: { "retail-facing": "restricted" } }), commitment())).toBe(false);
    expect(mayOwnRecord(person(["se_lead"], { clearance: { network: "general" } }), commitment({ sensitivity: "restricted" }))).toBe(false);
  });
});

describe("CR-F021-08 F-023's risk owner rule is unchanged", () => {
  const risk = (): RecordFacts => commitment({ table: "srih_risk" });

  it("fr_005 mayOwnRisk gives the same answer as mayOwnRecord for a risk", () => {
    for (const roles of [["engager"], ["executive"], ["se_lead"], ["approver"], []] as RoleId[][]) {
      expect(mayOwnRisk(person(roles), risk()), roles.join(",")).toBe(mayOwnRecord(person(roles), risk()));
    }
  });
});
