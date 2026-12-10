// F-023 T023 (TS-02; FR-025, NFR-INT-09, SIM-MCK-16): the risk register is served when the system is started.
// - The contract has 19 operations, and each answers a status it declares: none is unbuilt or unrouted.
// - With no token each is 401. No other route answers under /api/v1/risks.
// - The three screen addresses are served. No generic record door writes the three new tables.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { RISK_CONTRACT } from "../support/risk-doors";
import { users } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const OPERATION_COUNT = 19;

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

/** Each declared operation with its path filled with sample values and its declared statuses. */
function declaredOperations() {
  const document = loadContractFile(RISK_CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(RISK_CONTRACT, operation) as Json;
    return {
      method,
      path: path.replace("{level}", "elt").replace(/\{[^}]+\}/g, () => randomUUID()),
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

describe("TS-02 the risk register's door inventory (FR-025)", () => {
  it("fr_025 all 19 operations answer a status the contract declares: 0 unwired", async () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(OPERATION_COUNT);
    const token = await system.tokenFor(users().lead);
    const findings: string[] = [];
    for (const operation of operations) {
      const reply = await callAs(token, operation);
      if (reply.status === 501 || reply.status === 503) findings.push(`${operation.name} → ${reply.status}`);
      else if (isRouteMissing(reply)) findings.push(`${operation.name} → no route`);
      else if (!operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status} not declared`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_025 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      const reply = await callAs("not-a-token", operation);
      expect(reply.status, operation.name).toBe(401);
    }
  });

  it("fr_025 no other method or path answers under /api/v1/risks", async () => {
    const token = await system.tokenFor(users().lead);
    const id = randomUUID();
    const undeclared: Array<[string, string]> = [
      ["DELETE", `/api/v1/risks/${id}`], ["PUT", `/api/v1/risks/${id}`], ["POST", `/api/v1/risks/${id}`],
      ["POST", "/api/v1/risks/matrix"], ["GET", "/api/v1/risks/export"], ["GET", `/api/v1/risks/${id}/history`],
      ["GET", `/api/v1/risks/${id}/events`], ["GET", "/api/v1/risks/events"], ["POST", `/api/v1/risks/${id}/reopen`],
      ["POST", `/api/v1/risks/${id}/restore`], ["GET", "/api/v1/risks/settings/matrix"],
    ];
    for (const [method, path] of undeclared) {
      const reply = await callBackend(system, token, method, path);
      // A one-segment path is read as a risk id, so it is refused as a bad id rather than missing.
      const refused = isRouteMissing(reply) || (reply.status === 400 && method === "GET");
      expect(refused, `${method} ${path} ${reply.status}`).toBe(true);
    }
  });

  it("nfr_int_09 the register, new risk and risk page addresses are served", async () => {
    for (const path of ["/risks", "/risks/new", `/risks/${randomUUID()}`]) {
      const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}${path}`, { method: "GET", headers: {} });
      expect(reply.status, path).toBe(200);
      expect(reply.text, path).toContain('<div id="root">');
    }
  });

  it("fr_025 no generic record door writes a risk history line, event or relation", async () => {
    const token = await system.tokenFor(users().lead);
    for (const table of ["risk-escalation", "escalation-event", "risk-relation"]) {
      for (const [method, path] of [["POST", `/api/v1/records/${table}`], ["PATCH", `/api/v1/records/${table}/${randomUUID()}`]]) {
        const reply = await callBackend(system, token, method, path, { body: {}, headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" } });
        expect([400, 403, 404], `${method} ${path}`).toContain(reply.status);
      }
    }
  });
});
