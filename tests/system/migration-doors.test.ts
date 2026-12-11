// F-033 T095 (TS-02 inventory part; FR-044, FR-046, NFR-001, SC-009, SC-010): the F-033 doors are all served when the system is started.
// - The contract has 24 operations. Each answers a status the contract declares: not 501, not route-missing 404, not 503. A door
//   that still answers 501 fails here and is named. The not-built list is empty.
// - With no valid token each is 401, and no other route answers under the four F-033 areas.
// - The parts `onenote-notes` and `excel-workbooks` are ready and no generic `mock-SYS-005` or `mock-SYS-022` part is present.
// The four switches' refusals are tests/system/migration-switches.test.ts (T008), run with this file.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { MIGRATION_DOORS_NOT_BUILT } from "../support/migration-doors";

const CONTRACT = "specs/033-migration-import-and-knowledge/contracts/migration-bff.openapi.yaml";
let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));

function declaredOperations() {
  return operationsOf(loadContractFile(CONTRACT)).map(({ method, path, operation }) => {
    const resolved = dereference(CONTRACT, operation) as Json;
    return {
      method,
      path: path.replace(/\{[^}]+\}/g, () => randomUUID()),
      name: String(resolved.operationId),
      takesBody: resolved.requestBody !== undefined,
      declared: Object.keys((resolved.responses ?? {}) as Json),
    };
  });
}

const callAs = (token: string, operation: ReturnType<typeof declaredOperations>[number]) =>
  callBackend(system, token, operation.method, operation.path, {
    ...(operation.takesBody ? { body: {} } : {}),
    headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" },
  });

describe("TS-02 the F-033 doors' inventory (FR-044)", () => {
  it("fr_044 every door is built: the not-built list is empty", () => {
    expect(MIGRATION_DOORS_NOT_BUILT).toEqual([]);
  });

  it("fr_044 each of the 24 operations is routed and answers a status the contract declares", async () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(24);
    const steward = seededUsers().find((user) => user.roles.includes("data_steward"))!;
    const token = await system.tokenFor(steward.hubUserId);
    const findings: string[] = [];
    for (const operation of operations) {
      const reply = await callAs(token, operation);
      if (reply.status === 501) findings.push(`${operation.name} → 501: not built`);
      else if (reply.status === 503) findings.push(`${operation.name} → 503: unavailable with no fault set`);
      else if (reply.status === 404 && !isProblemBody(reply)) findings.push(`${operation.name} → no route`);
      else if (!operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status} not declared`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_044 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) expect((await callAs("not-a-token", operation)).status, operation.name).toBe(401);
  });

  it("fr_044 no other route answers under the four F-033 areas", async () => {
    const steward = seededUsers().find((user) => user.roles.includes("data_steward"))!;
    const token = await system.tokenFor(steward.hubUserId);
    for (const path of ["/api/v1/migration/unknown", "/api/v1/onenote/unknown", "/api/v1/knowledge-sessions/unknown/unknown/unknown", "/api/v1/exports/unknown"]) {
      expect((await callBackend(system, token, "GET", path, {})).status, path).toBe(404);
    }
  });
});

describe("TS-02 the two parts (FR-046, SC-010)", () => {
  it("fr_046 onenote-notes and excel-workbooks are ready, and no generic mock part holds their seeds", () => {
    expect(system.partNames).toContain("onenote-notes");
    expect(system.partNames).toContain("excel-workbooks");
    expect(system.partNames).not.toContain("mock-SYS-005");
    expect(system.partNames).not.toContain("mock-SYS-022");
    expect(system.readySeconds).toBeLessThanOrEqual(300);
  });
});
