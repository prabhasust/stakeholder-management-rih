// Every capture operation is served, and no other capture route exists (TS-02; FR-033, P10). The doors are built one
// story at a time, so "built" and "listed as served" stay failing until the last door is built (T078).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { CAPTURE_CONTRACT, CAPTURE_DOOR_CALLS, callCaptureDoor, isRouteMissing } from "../support/capture-doors";

let system: StartedSystem;
let token: string;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  const engager = seededUsers().find((user) => user.roles.includes("engager") && user.scopes.includes("network"))!;
  token = await system.tokenFor(engager.hubUserId);
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-02 the capture contract's operations are the capture routes", () => {
  it("fr_033 the test calls every operation of the contract, once", () => {
    const declared = operationsOf(loadContractFile(CAPTURE_CONTRACT)).map(({ operation }) => String(operation.operationId));
    expect(declared).toHaveLength(16);
    expect(CAPTURE_DOOR_CALLS.map((door) => door.operationId).sort()).toEqual([...declared].sort());
  });

  it.each(CAPTURE_DOOR_CALLS)("fr_033 $operationId is routed", async (door) => {
    const reply = await callCaptureDoor(system, token, door);
    expect(isRouteMissing(reply), `${door.method} ${door.path} answered ${reply.status}`).toBe(false);
  });

  it.each([
    ["GET", "/api/v1/capture"],
    ["GET", "/api/v1/capture/saves"],
    ["GET", "/api/v1/capture/items/5eed0018-0000-4000-8000-000000000001"],
    ["DELETE", "/api/v1/capture/items/5eed0018-0000-4000-8000-000000000001"],
    ["POST", "/api/v1/capture/rate"],
    ["DELETE", "/api/v1/capture/calendar-matching"],
    ["GET", "/api/v1/capture/waiting-attachments"],
    ["POST", "/api/v1/interactions/5eed0018-0000-4000-8000-000000000001/documents"],
  ])("fr_033 %s %s is not a route", async (method, path) => {
    const reply = await callBackend(system, token, method, path);
    expect(isRouteMissing(reply), `answered ${reply.status} ${reply.text.slice(0, 120)}`).toBe(true);
  });

  it.each(CAPTURE_DOOR_CALLS)("p10 $operationId is built: it answers, and not 501", async (door) => {
    const reply = await callCaptureDoor(system, token, door);
    expect(isRouteMissing(reply)).toBe(false);
    expect(reply.status).not.toBe(501);
  });

  it("p10 the capture contract is listed as served, so the door inventory walks it", () => {
    expect(SERVED_CONTRACTS.map((contract) => contract.path)).toContain(CAPTURE_CONTRACT);
  });
});
