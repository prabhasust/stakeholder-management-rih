// F-021 T018 (TS-02; FR-035, NFR-INT-09): the commitment doors are served when the system is started.
// - The contract has 15 operations. Each is routed: it answers a status the contract declares, or 501 while its door
//   is still on the not-built list (tests/support/commitment-doors.ts). A built door must not stay on that list.
// - With no token each is 401. No other route answers under /api/v1/commitments.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { COMMITMENT_CONTRACT, COMMITMENT_DOORS_NOT_BUILT } from "../support/commitment-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

function declaredOperations() {
  const document = loadContractFile(COMMITMENT_CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(COMMITMENT_CONTRACT, operation) as Json;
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

describe("TS-02 the commitment doors' inventory (FR-035)", () => {
  it("fr_035 the not-built list names only operations of the contract", () => {
    const names = declaredOperations().map((operation) => operation.name);
    for (const listed of COMMITMENT_DOORS_NOT_BUILT) expect(names, listed).toContain(listed);
  });

  it("fr_035 each of the 15 operations is routed; a 501 is allowed only for a door on the not-built list", async () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(15);
    const lead = seededUsers().find((user) => user.roles.includes("se_lead"))!;
    const token = await system.tokenFor(lead.hubUserId);
    const findings: string[] = [];
    for (const operation of operations) {
      const reply = await callAs(token, operation);
      const listed = COMMITMENT_DOORS_NOT_BUILT.includes(operation.name);
      if (reply.status === 501) {
        if (!listed) findings.push(`${operation.name} → 501 but not on the not-built list`);
      } else if (listed) findings.push(`${operation.name} → ${reply.status}: built, so remove it from the not-built list`);
      else if (reply.status === 503) findings.push(`${operation.name} → 503`);
      else if (isRouteMissing(reply)) findings.push(`${operation.name} → no route`);
      else if (!operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status} not declared`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_035 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      const reply = await callAs("not-a-token", operation);
      expect(reply.status, operation.name).toBe(401);
    }
  });
});
