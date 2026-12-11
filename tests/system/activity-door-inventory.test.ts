// F-035 T025 (TS-02; FR-026, SC-010, BE-08, BE-09, T-16): the activity doors are served when the system is started.
// - The contract has 10 operations (5 reads, 5 writes) under /api/v1/activity, and the contract is one of the served contracts.
// - Each operation is routed: it answers a status the contract declares, or 501 while it is on the not-built list
//   (tests/support/activity-doors.ts). A built door must not stay on that list, so the list only shrinks.
// - With no valid token each is 401. No other method or path answers under /api/v1/activity.
// - `/feed`, `/feed/following` and `/feed/for/people/<id>` are served by the started web app, and the navigation item `feed` is built.
// Expected to fail until the closing run (T070) for the doors and the navigation item not yet built.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue/navigation-catalogue";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ACTIVITY_BASE, ACTIVITY_CONTRACT, ACTIVITY_DOORS_NOT_BUILT, callDeclared, declaredOperations, tokenForRole } from "../support/activity-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

describe("TS-02 the activity doors' inventory (FR-026)", () => {
  it("fr_026 the contract is one of the served contracts", () => {
    expect(SERVED_CONTRACTS.some((contract) => contract.path === ACTIVITY_CONTRACT && contract.servedBy === "backend")).toBe(true);
  });

  it("fr_026 the not-built list names only operations of the contract", () => {
    const names = declaredOperations().map((operation) => operation.name);
    for (const listed of ACTIVITY_DOORS_NOT_BUILT) expect(names, listed).toContain(listed);
  });

  it("fr_026 the 10 operations (5 reads, 5 writes) are the only ones, all under /api/v1/activity", () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(10);
    expect(operations.filter((operation) => operation.method === "GET")).toHaveLength(5);
    for (const operation of operations) expect(operation.path.startsWith(ACTIVITY_BASE), operation.name).toBe(true);
  });

  it("sc_010 each operation answers a status the contract declares; a 501 only for a door on the not-built list", async () => {
    const token = await tokenForRole(system, "se_lead");
    const findings: string[] = [];
    for (const operation of declaredOperations()) {
      const reply = await callDeclared(system, token, operation);
      const listed = ACTIVITY_DOORS_NOT_BUILT.includes(operation.name);
      if (reply.status === 501) {
        if (!listed) findings.push(`${operation.name} → 501 but not on the not-built list`);
      } else if (listed) findings.push(`${operation.name} → ${reply.status}: built, so remove it from the not-built list`);
      else if (isRouteMissing(reply)) findings.push(`${operation.name} → no route`);
      else if (reply.status === 503) findings.push(`${operation.name} → 503`);
      else if (!operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status} not declared`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it("be_08 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      const reply = await callDeclared(system, "not-a-token", operation);
      expect(reply.status, operation.name).toBe(401);
    }
  });

  it("t_16 no other method or path answers under /api/v1/activity", async () => {
    const token = await tokenForRole(system, "se_lead");
    const id = randomUUID();
    const undeclared: Array<[string, string]> = [
      ["POST", `${ACTIVITY_BASE}/feed`], ["DELETE", `${ACTIVITY_BASE}/feed`], ["GET", `${ACTIVITY_BASE}/export`],
      ["PATCH", `${ACTIVITY_BASE}/records/people/${id}/follow`], ["GET", `${ACTIVITY_BASE}/records/people/${id}/mentions`],
      ["DELETE", `${ACTIVITY_BASE}/records/people/${id}/mentions`], ["GET", `${ACTIVITY_BASE}/items/change/${id}/noted`],
      ["POST", `${ACTIVITY_BASE}/items/change/${id}/noted`], ["GET", `${ACTIVITY_BASE}/counts`],
    ];
    for (const [method, path] of undeclared) {
      const reply = await callBackend(system, token, method, path);
      expect(isRouteMissing(reply) || reply.status === 405, `${method} ${path} ${reply.status}`).toBe(true);
    }
  });

  it("fr_027 /feed, /feed/following and /feed/for/people/<id> are served by the started web app", async () => {
    for (const path of ["/feed", "/feed/following", `/feed/for/people/${randomUUID()}`]) {
      const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}${path}`, { method: "GET", headers: {} });
      expect(reply.status, path).toBe(200);
      expect(reply.text, path).toContain('<div id="root">');
    }
  });

  it("fr_027 the navigation item feed is built (CR-F035-05)", () => {
    // Compared as text: the key `feed` joins `NavigationItemKey` when T043 builds the item.
    expect(NAVIGATION_CATALOGUE.find((candidate) => String(candidate.itemKey) === "feed")).toMatchObject({ path: "/feed", built: true });
  });
});
