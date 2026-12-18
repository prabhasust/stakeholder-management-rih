// T011 (FR-014, FR-016, FR-017, FR-020, FR-028, NFR-SEC-A03; D-01): the new class `totals`, who holds it, and the tables
// that have no class. The whole-hub totals (the virtual kind `hub-totals` and the measure results) are view and create
// for the hub administrator and nothing for any other role. The usage marks have no class, so every user token is
// refused whatever the role (fail closed, constitution P7).
import { describe, expect, it } from "vitest";
import {
  areasFor, decideAction, kindClassOf, ROLE_IDS, ROLE_RIGHTS, type Action, type RecordFacts, type RoleId, type UserAccess,
} from "../../packages/access-model";
import { roleStep } from "../../services/bff/src/access/access-request";
import { factsOf } from "../../services/bff/src/access/record-facts";

const ME = "00000000-0000-4000-8000-00000000d001";
const ACTIONS: readonly Action[] = ["view", "create", "edit", "approve", "export", "delete"];

function holding(...roles: RoleId[]): UserAccess {
  return { hubUserId: ME, roles, scopes: ["network"], clearance: { network: "restricted" }, holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [] };
}

const totalsRecord = (table: string): RecordFacts => ({ table, kindClass: "totals", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false });

describe("class totals (D-01)", () => {
  it("fr_028 the measure results and the virtual hub totals are in class totals", () => {
    expect(kindClassOf("srih_measureresult")).toBe("totals");
    expect(kindClassOf("hub-totals")).toBe("totals");
  });

  it("fr_028 the two reference tables are configuration", () => {
    expect(kindClassOf("srih_interactiontype")).toBe("configuration");
    expect(kindClassOf("srih_ratingvalue")).toBe("configuration");
  });

  it.each(["srih_measureresult", "hub-totals"])("nfr_sec_a03 the hub administrator may view and create %s and may do nothing else with it", (table) => {
    const admin = holding("hub_administrator");
    for (const action of ACTIONS) {
      const allowed = action === "view" || action === "create";
      expect(decideAction(admin, action, totalsRecord(table)).allowed, `${action} ${table}`).toBe(allowed);
    }
  });

  it.each(ROLE_IDS.filter((role) => role !== "hub_administrator"))("nfr_sec_a03 %s is refused every action on totals", (role) => {
    for (const action of ACTIONS) {
      expect(decideAction(holding(role), action, totalsRecord("srih_measureresult")).allowed, `${role} ${action}`).toBe(false);
    }
  });

  it("nfr_sec_a03 no other role's rights gained a totals grant", () => {
    const holders = ROLE_IDS.filter((role) => ACTIONS.some((action) => ROLE_RIGHTS[role][action].some((grant) => grant.kindClass === "totals")));
    expect(holders).toEqual(["hub_administrator"]);
  });

  it("fr_028 a record with no scope or level of its own is hub-wide and general, as a configuration row is", () => {
    const facts = factsOf("measure-result", { measure: "six-week-question", met: true });
    expect(facts).toMatchObject({ kindClass: "totals", scope: "hub-wide", sensitivity: "general" });
  });

  it("fr_020 the allowed-areas answer gives the totals key: view and create for the administrator, an empty list for others", () => {
    expect(areasFor(holding("hub_administrator")).actions.totals).toEqual(["view", "create"]);
    expect(areasFor(holding("engager")).actions.totals).toEqual([]);
    expect(areasFor(holding("compliance_reviewer")).actions.totals).toEqual([]);
  });
});

describe("the usage marks have no class, so no user token reaches them", () => {
  it("fr_021 weekly activity has no class", () => {
    expect(kindClassOf("srih_weeklyactivity")).toBeUndefined();
  });

  // The role step the BFF runs before any store call (access-request.ts) refuses a table with no class for every role
  // and every action; the store's own refusal of a user token (RS-35) is tested with the records mock.
  it.each(ROLE_IDS)("fr_021 %s is refused every action on a usage mark by the role step", (role) => {
    for (const action of ACTIONS) {
      const decision = roleStep(holding(role), action, kindClassOf("srih_weeklyactivity"));
      expect(decision?.allowed, `${role} ${action}`).toBe(false);
    }
  });
});
