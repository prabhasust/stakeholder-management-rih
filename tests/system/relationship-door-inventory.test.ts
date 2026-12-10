// F-025 T027 (TS-02; FR-023, FR-019, SC-009, BE-08): the relationship doors are served when the system is started.
// - The contract has 13 operations (7 reads, 6 changes), and each answers a status it declares: none is unbuilt or unrouted.
// - With no token each is 401. No other route answers under /api/v1/relationships.
// - The four screen addresses are served and the "Priority map" navigation item is built.
// Expected to fail until the doors are built (T037, T044, T084 closes the run).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue/navigation-catalogue";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callDeclared, declaredOperations, RELATIONSHIP_BASE, RELATIONSHIP_CONTRACT, tokenForRole } from "../support/relationship-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const OPERATION_COUNT = 13;
const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

describe("TS-02 the relationship doors' inventory (FR-023)", () => {
  it("fr_023 the contract is one of the served contracts", () => {
    expect(SERVED_CONTRACTS.some((contract) => contract.path === RELATIONSHIP_CONTRACT && contract.servedBy === "backend")).toBe(true);
  });

  it("fr_023 all 13 operations answer a status the contract declares: 0 unwired", async () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(OPERATION_COUNT);
    expect(operations.filter((operation) => operation.method === "GET")).toHaveLength(7);
    const token = await tokenForRole(system, "se_lead");
    const findings: string[] = [];
    for (const operation of operations) {
      const reply = await callDeclared(system, token, operation);
      if (reply.status === 501) findings.push(`${operation.name} → 501`);
      else if (isRouteMissing(reply)) findings.push(`${operation.name} → no route`);
      else if (!operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status} not declared`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_023 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      const reply = await callDeclared(system, "not-a-token", operation);
      expect(reply.status, operation.name).toBe(401);
    }
  });

  it("fr_023 no other method or path answers under /api/v1/relationships", async () => {
    const token = await tokenForRole(system, "se_lead");
    const id = randomUUID();
    const undeclared: Array<[string, string]> = [
      ["DELETE", `${RELATIONSHIP_BASE}/person/${id}`], ["GET", `${RELATIONSHIP_BASE}/export`], ["POST", `${RELATIONSHIP_BASE}/priority`],
      ["PUT", `${RELATIONSHIP_BASE}/person/${id}/assessments`], ["GET", `${RELATIONSHIP_BASE}/status`], ["POST", `${RELATIONSHIP_BASE}/heat-map`],
      ["GET", `${RELATIONSHIP_BASE}/settings/priority-weights`], ["DELETE", `${RELATIONSHIP_BASE}/settings/stale-days`],
    ];
    for (const [method, path] of undeclared) {
      const reply = await callBackend(system, token, method, path);
      expect(isRouteMissing(reply) || reply.status === 405, `${method} ${path} ${reply.status}`).toBe(true);
    }
  });

  it("fr_024 the priority map, map view, heat map and needs-attention addresses are served", async () => {
    for (const path of ["/priority-map", "/priority-map?view=map", "/priority-map/heat-map", "/priority-map/needs-attention"]) {
      const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}${path}`, { method: "GET", headers: {} });
      expect(reply.status, path).toBe(200);
      expect(reply.text, path).toContain('<div id="root">');
    }
  });

  it("fr_024 the Priority map navigation item is built (CR-F025-05)", () => {
    const item = NAVIGATION_CATALOGUE.find((candidate) => candidate.itemKey === "priority-map");
    expect(item).toMatchObject({ path: "/priority-map", built: true });
  });
});
