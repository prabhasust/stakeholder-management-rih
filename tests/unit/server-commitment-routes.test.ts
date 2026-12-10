// F-021 T017 (FR-035; CR-F021-07, NFR-SEC-02): the started backend routes the commitment doors under /api/v1/commitments.
// - Each of the contract's 15 operations is routed (a 501 "not built" is fine until its door lands, a missing route is not).
// - With no valid token each is 401.
// - A write body over 20,000 characters is 413 and nothing is read further; no other method or path answers.
// Written first: it fails until T018 adds the route kinds. Synthetic seeded users only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const COMMITMENT_CONTRACT = "specs/021-commitments-and-obligations/contracts/commitment-bff.openapi.yaml";
const MAX_BODY_CHARACTERS = 20_000;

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
    };
  });
}

const callWith = (token: string, operation: ReturnType<typeof declaredOperations>[number], body?: unknown) =>
  callBackend(system, token, operation.method, operation.path, {
    ...(operation.takesBody ? { body: body ?? {} } : {}),
    headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"" },
  });

const leadToken = () => {
  const lead = seededUsers().find((user) => user.roles.includes("se_lead"));
  if (!lead) throw new Error("No seeded S&E lead.");
  return system.tokenFor(lead.hubUserId);
};

describe("TS-02 the backend routes the commitment doors (FR-035)", () => {
  it("fr_035 the contract has 15 operations, 10 of them writes", () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(15);
    expect(operations.filter((operation) => operation.method !== "GET")).toHaveLength(10);
  });

  it("fr_035 each operation is routed: none is a missing route", async () => {
    const token = await leadToken();
    const missing: string[] = [];
    for (const operation of declaredOperations()) {
      const reply = await callWith(token, operation);
      if (isRouteMissing(reply)) missing.push(operation.name);
    }
    expect(missing).toEqual([]);
  }, 120_000);

  it("fr_035 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      const reply = await callWith("not-a-token", operation);
      expect(reply.status, operation.name).toBe(401);
    }
  });

  it("nfr_sec_02 a write body over 20,000 characters is 413 and names nothing", async () => {
    const token = await leadToken();
    const tooLong = { title: "x".repeat(MAX_BODY_CHARACTERS + 1) };
    for (const operation of declaredOperations().filter((one) => one.takesBody)) {
      const reply = await callWith(token, operation, tooLong);
      expect(reply.status, operation.name).toBe(413);
      expect(isProblemBody(reply), operation.name).toBe(true);
    }
  }, 120_000);

  it("fr_035 a body of exactly 20,000 characters is read, not refused as too large", async () => {
    const token = await leadToken();
    const create = declaredOperations().find((operation) => operation.name === "createCommitment")!;
    // `{"title":"` is 10 characters and `"}` is 2.
    const reply = await callWith(token, create, { title: "x".repeat(MAX_BODY_CHARACTERS - 12) });
    expect(reply.status).not.toBe(413);
  });

  it("fr_035 no other method or path answers under /api/v1/commitments", async () => {
    const token = await leadToken();
    const id = randomUUID();
    const undeclared: Array<[string, string]> = [
      ["PUT", `/api/v1/commitments/${id}`], ["POST", `/api/v1/commitments/${id}`], ["POST", "/api/v1/commitments/board"],
      ["POST", "/api/v1/commitments/export"], ["GET", `/api/v1/commitments/${id}/history`], ["POST", `/api/v1/commitments/${id}/reopen`],
      ["GET", `/api/v1/commitments/${id}/owner`], ["POST", "/api/v1/commitments/mine/summary"], ["DELETE", "/api/v1/commitments"],
    ];
    for (const [method, path] of undeclared) {
      const reply = await callBackend(system, token, method, path);
      expect(isRouteMissing(reply), `${method} ${path} ${reply.status}`).toBe(true);
    }
  });
});
