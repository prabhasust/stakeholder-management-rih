// F-045 T020 (FR-008, FR-016; DEC-F045-16): the shell's routing. The seven operations of the contract are recognised, nothing else is
// (no delete of an item, no change of a decision), an operation with no door answers "not built", and the Q4 roles are the two the
// data model names.
import { describe, expect, it } from "vitest";
import { Q4_ROLES, holdsQ4Role } from "../../../services/bff/src/policy-watch/access";
import {
  BUILT_POLICY_WATCH_DOORS, policyWatchOperationIsWrite, policyWatchOperationTakesBody, policyWatchRouteOf, servePolicyWatchDoor, type PolicyWatchOperation,
} from "../../../services/bff/src/policy-watch/routes";
import { POLICY_WATCH_OPERATION_IDS } from "../../helpers/policy-watch-contract";

const ID = "7d1c2b0e-4f3a-4c59-9a8e-0b6f5d2a1c33";
const BASE = "/api/v1/policy-watch";
const CASES: Array<[string, string, PolicyWatchOperation]> = [
  ["GET", `${BASE}/items`, "listWatchItems"],
  ["GET", `${BASE}/items/${ID}`, "getWatchItem"],
  ["POST", `${BASE}/items/${ID}/decisions`, "decideSuggestion"],
  ["POST", `${BASE}/items/${ID}/links`, "linkWatchItem"],
  ["DELETE", `${BASE}/items/${ID}/links/${ID}`, "removeWatchLink"],
  ["POST", `${BASE}/items/${ID}/receipts`, "recordReceipt"],
  ["GET", `${BASE}/linked-to/issues/${ID}`, "listLinkedWatchItems"],
];

describe("the watch routes (fr_016)", () => {
  it.each(CASES)("fr_016 %s %s is %s", (method, path, operation) => {
    expect(policyWatchRouteOf(method, path)?.operation).toBe(operation);
  });

  it("fr_016 the seven operations are exactly the contract's", () => {
    expect(CASES.map(([, , operation]) => operation).sort()).toEqual([...POLICY_WATCH_OPERATION_IDS].sort());
  });

  it("fr_016 reads the path values", () => {
    expect(policyWatchRouteOf("DELETE", `${BASE}/items/a/links/b`)).toEqual({ operation: "removeWatchLink", id: "a", linkId: "b" });
    expect(policyWatchRouteOf("GET", `${BASE}/linked-to/people/p`)).toEqual({ operation: "listLinkedWatchItems", recordKind: "people", recordId: "p" });
  });

  it.each([
    ["DELETE", `${BASE}/items/${ID}`], ["PATCH", `${BASE}/items/${ID}`], ["PUT", `${BASE}/items/${ID}/decisions`], ["DELETE", `${BASE}/items/${ID}/decisions`],
    ["POST", `${BASE}/items`], ["GET", `${BASE}/items/${ID}/links`], ["GET", `${BASE}/other`], ["GET", "/api/v1/issues"],
  ])("fr_008 %s %s is no watch operation (nothing deletes or changes an item or a decision)", (method, path) => {
    expect(policyWatchRouteOf(method, path)).toBeUndefined();
  });

  it("fr_008 three operations take a body, four changes need a key, and the removal takes no body", () => {
    const bodies = CASES.map(([, , operation]) => operation).filter(policyWatchOperationTakesBody);
    expect(bodies.sort()).toEqual(["decideSuggestion", "linkWatchItem", "recordReceipt"]);
    expect(CASES.map(([, , operation]) => operation).filter(policyWatchOperationIsWrite)).toHaveLength(4);
    expect(policyWatchOperationTakesBody("removeWatchLink")).toBe(false);
  });
});

describe("the shell's doors (fr_016)", () => {
  // A door that is built is tested in tests/integration/policy-watch. T077 built the last one, so all seven operations have a door now.
  it("fr_016 every operation of the contract has a door", () => {
    expect(CASES.filter(([, , operation]) => BUILT_POLICY_WATCH_DOORS[operation] === undefined)).toEqual([]);
  });
  // An operation with no door in the table must still answer "not built" (501), so a door taken out can never be served by accident.
  it.each(CASES)("fr_016 %s %s answers not built when its door is not in the table", async (method, path, operation) => {
    const door = BUILT_POLICY_WATCH_DOORS[operation];
    delete BUILT_POLICY_WATCH_DOORS[operation];
    try {
      const route = policyWatchRouteOf(method, path)!;
      const served = await servePolicyWatchDoor({} as never, { claims: {} as never, requestId: ID, route, query: new URLSearchParams() });
      expect(served).toEqual({ kind: "not_built" });
    } finally {
      BUILT_POLICY_WATCH_DOORS[operation] = door;
    }
  });
});

describe("the Q4 roles (fr_007)", () => {
  it("fr_007 are the S&E Lead and the Data Steward, and no other role", () => {
    expect([...Q4_ROLES].sort()).toEqual(["data_steward", "se_lead"]);
    expect(holdsQ4Role(["se_lead"])).toBe(true);
    expect(holdsQ4Role(["engager", "data_steward"])).toBe(true);
    expect(holdsQ4Role(["engager", "relationship_owner", "approver", "executive", "hub_administrator", "compliance_reviewer", "support_admin"])).toBe(false);
    expect(holdsQ4Role([])).toBe(false);
  });
});
