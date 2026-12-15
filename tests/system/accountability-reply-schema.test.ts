// F-026 T063 (TS-01 pass condition; FR-017, NFR-INT-09, FR-010): every reply the doors give through `startSystem()` matches the
// contract, run through T001's `validateAccountabilityReply`: the 200 bodies of each door for the key's views, and the
// 400, 401, 403, 429 and 503 problem bodies the door tests provoke. The contract declares no 404 for its GET operations
// (any other method is the router's 404, research R-09), so a 404 body is checked against the contract's `Problem`
// schema. A reply with an undeclared property fails. The test counts the replies it checked and fails on 0.
// Green door by door: owners at T042, list at T032, board and arrange=column at T048; the error replies at T026.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ACCOUNTABILITY_CONTRACT, validateAccountabilityReply } from "../helpers/accountability-reply-validator";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ACCOUNTABILITY_BASE, DOOR_PATHS, callDoor, queryOf, testerId, viewsOf, type AccountabilityDoor } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

const VALIDATOR_DOOR = { listAccountabilityItems: "list", getAccountabilityBoard: "board", listAccountabilityOwners: "owners" } as const;

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

let checked = 0;
function expectValid(door: AccountabilityDoor, reply: DoorReply): void {
  expect(validateAccountabilityReply(VALIDATOR_DOOR[door], reply.status, reply.body), `${door} ${reply.status}`).toEqual([]);
  checked += 1;
}

describe("TS-01 every 200 reply matches the contract", () => {
  it.each(["listAccountabilityItems", "getAccountabilityBoard"] as const)("fr_017 %s: each view of the key, for each tester who may open the view", async (door) => {
    for (const view of viewsOf(door, undefined, (one) => one.tester !== "admin")) {
      const reply = await callDoor(system, await system.tokenFor(testerId(view.tester)), door, queryOf(view));
      expect(reply.status, `${view.viewId}: ${reply.text}`).toBe(200);
      expectValid(door, reply);
    }
  }, 600_000);

  it("fr_017 listAccountabilityOwners for each tester who may open the view", async () => {
    for (const tester of ["engagerGeneral", "engagerOwner", "retailEngager", "execFull"] as const) {
      const reply = await callDoor(system, await system.tokenFor(testerId(tester)), "listAccountabilityOwners");
      expect(reply.status, reply.text).toBe(200);
      expectValid("listAccountabilityOwners", reply);
    }
  }, 120_000);
});

describe("TS-01 every problem reply matches the contract", () => {
  it.each(Object.keys(DOOR_PATHS) as AccountabilityDoor[])("fr_010 %s: 400, 401, 403 and 503", async (door) => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const badRequest = await callBackend(system, token, "GET", `${DOOR_PATHS[door]}?colour=red`);
    expect(badRequest.status).toBe(400);
    expectValid(door, badRequest);
    const notSignedIn = await callBackend(system, undefined, "GET", DOOR_PATHS[door]);
    expect(notSignedIn.status).toBe(401);
    expectValid(door, notSignedIn);
    const notAllowed = await callDoor(system, await system.tokenFor(testerId("admin")), door);
    expect(notAllowed.status).toBe(403);
    expectValid(door, notAllowed);
    system.records.setFault("bad_data");
    try {
      const unavailable = await callDoor(system, token, door);
      expect(unavailable.status).toBe(503);
      expectValid(door, unavailable);
    } finally {
      system.records.setFault("none");
    }
  }, 120_000);

  it("fr_016 429 throttled, on a system of its own (the circuit breaker opens after five failures)", async () => {
    const own = await startSystem({ write: () => undefined });
    try {
      const token = await own.tokenFor(testerId("engagerGeneral"));
      own.records.setFault("throttled");
      const reply = await callDoor(own, token, "listAccountabilityItems");
      expect(reply.status).toBe(429);
      expectValid("listAccountabilityItems", reply);
    } finally {
      await own.stop();
    }
  }, 180_000);

  it("fr_008 the router's 404 for another method is a contract Problem", async () => {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const problem = ajv.compile(dereference(ACCOUNTABILITY_CONTRACT, followRef(ACCOUNTABILITY_CONTRACT, "#/components/schemas/Problem").node) as Json);
    const reply = await callBackend(system, await system.tokenFor(testerId("engagerGeneral")), "DELETE", ACCOUNTABILITY_BASE);
    expect(reply.status).toBe(404);
    expect(problem(reply.body), JSON.stringify(problem.errors)).toBe(true);
    checked += 1;
  });

  it("fr_017 the replies checked are counted, and there were some", () => {
    expect(checked).toBeGreaterThan(0);
  });
});
