// F-022 T063 (T-START-01; FR-026, SIM-CON-08, IT-109, SC-012): the issue and library doors are served when the system is started.
// - The contract has 25 operations and each is routed through `startSystem()`: none answers 501 `not_built`, none is a missing route, and none
//   answers 503 with no fault set. A call with no valid token answers 401.
// - The served-contract list holds the contract, served by the backend.
// NOT RUN while seed GEN-034 has no review record: a started system stops there (a person writes the record). The same 25 operations are called in
// process, with the contract's declared statuses checked, by tests/integration/f022-doors-answer.test.ts, which does run.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { messageLayout } from "../support/issue-doors";
import { sweepProfilePath } from "../support/register-doors";

const CONTRACT = "specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));

function declaredOperations() {
  const document = loadContractFile(CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(CONTRACT, operation) as Json;
    return { method, path: path.replace(/\{[^}]+\}/g, () => randomUUID()), name: String(resolved.operationId), takesBody: resolved.requestBody !== undefined };
  });
}

describe("T-START-01 the issue and library doors are served (FR-026)", () => {
  it("fr_026 the contract has 25 operations and is served by the backend", () => {
    expect(declaredOperations()).toHaveLength(25);
    expect(SERVED_CONTRACTS.find((contract) => contract.path === CONTRACT)).toMatchObject({ servedBy: "backend", feature: "F-022" });
  });

  it("fr_026 each operation is routed and answers: never 501, never a missing route, never 503 with no fault set", async () => {
    const token = await system.tokenFor(messageLayout().userIds.owner);
    const findings: string[] = [];
    for (const operation of declaredOperations()) {
      const reply = await callBackend(system, token, operation.method, operation.path, {
        ...(operation.takesBody ? { body: {} } : {}), headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" },
      });
      if (reply.status === 501 || reply.status === 503 || (reply.status === 404 && !isProblemBody(reply))) findings.push(`${operation.name} → ${reply.status}`);
    }
    expect(findings).toEqual([]);
  });

  it("fr_026 with no valid token each operation answers 401", async () => {
    for (const operation of declaredOperations()) {
      const reply = await callBackend(system, "not-a-token", operation.method, operation.path, { ...(operation.takesBody ? { body: {} } : {}) });
      expect(reply.status, operation.name).toBe(401);
    }
  });
});
