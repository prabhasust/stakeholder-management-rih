// T003 (T-START-01; CR-F030-07; FR-001 to FR-021, NFR-INT-06, P10): the started backend serves the briefing contract, and each
// of its six routes answers with a status the contract declares for it (never "no such route", never 501 not built).
// Written here, before the routes: it fails until they exist (generate, issues and the AI-line action at T013, review and
// export at T023, meetings at T027).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { isRouteMissing } from "../support/capture-doors";

const CONTRACT = "specs/030-one-click-briefing-pack/contracts/briefing-bff.openapi.yaml";
/** A made-up id that no seeded record holds, so a route answers its own refusal and never needs seeded data. */
const NO_SUCH_ID = "5eed0030-0000-4000-8000-000000000001";
const A_SEAL_THAT_IS_NOT_VALID = "v1.AAAA.AAAA";

interface Call { operationId: string; method: string; path: string; body?: unknown; keyed?: boolean }

const CALLS: readonly Call[] = [
  { operationId: "generateBriefing", method: "POST", path: "/api/v1/briefings", body: { subject: { kind: "person", id: NO_SUCH_ID }, timeFrame: "last-6-months", roleIds: [] } },
  { operationId: "actOnAiLine", method: "POST", path: "/api/v1/briefings/ai-line-actions", keyed: true, body: { seal: A_SEAL_THAT_IS_NOT_VALID, lineId: "0123456789abcdef", action: "confirm" } },
  { operationId: "markBriefingReviewed", method: "POST", path: "/api/v1/briefings/reviews", body: { seal: A_SEAL_THAT_IS_NOT_VALID } },
  { operationId: "exportBriefing", method: "POST", path: "/api/v1/briefings/exports", keyed: true, body: { seal: A_SEAL_THAT_IS_NOT_VALID, format: "docx", confirmedTexts: [] } },
  { operationId: "listBriefingMeetings", method: "GET", path: "/api/v1/briefings/meetings" },
  { operationId: "listBriefingIssues", method: "GET", path: "/api/v1/briefings/issues" },
];

let system: StartedSystem;
let token: string;
beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  const engager = seededUsers().find((user) => user.roles.includes("engager") && user.scopes.includes("network"))!;
  token = await system.tokenFor(engager.hubUserId);
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const callDoor = (call: Call): Promise<DoorReply> =>
  callBackend(system, token, call.method, call.path, { body: call.body, headers: call.keyed ? { "idempotency-key": randomUUID() } : undefined });

describe("T-START-01 the started backend serves the briefing contract", () => {
  it("the served-contract inventory lists briefing-bff.openapi.yaml, served by the backend for F-030", () => {
    expect(SERVED_CONTRACTS).toEqual(expect.arrayContaining([expect.objectContaining({ path: CONTRACT, servedBy: "backend", feature: "F-030" })]));
  });

  it("the test calls every operation of the contract, once", () => {
    const declared = operationsOf(loadContractFile(CONTRACT)).map(({ operation }) => String(operation.operationId));
    expect(declared).toHaveLength(6);
    expect(CALLS.map((call) => call.operationId).sort()).toEqual([...declared].sort());
  });

  it.each(CALLS)("$operationId answers with a status the contract declares, and is built", async (call) => {
    const operation = operationsOf(loadContractFile(CONTRACT)).find(({ operation: found }) => found.operationId === call.operationId)!;
    const declared = Object.keys(operation.operation.responses as Record<string, unknown>);
    const reply = await callDoor(call);
    expect(isRouteMissing(reply), `${call.method} ${call.path} is not a route`).toBe(false);
    expect(reply.status, `${call.method} ${call.path}: ${reply.text.slice(0, 160)}`).not.toBe(501);
    expect(declared, `${call.method} ${call.path} answered ${reply.status}`).toContain(String(reply.status));
    expect(reply.headers["x-request-id"], "every reply echoes the request id").toBe(reply.requestId);
  });
});
