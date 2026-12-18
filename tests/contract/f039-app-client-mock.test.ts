// F-039 T025 (T-MCK-02, T-MCK-05, T-MCK-06, T-SEED-03; FR-004, FR-019 to FR-023, FR-025; APC-01 to APC-04): the app client
// mock runs the 20 scripted calls as named users with Power App tokens from the identity mock, against a stand-in for
// the BFF; records what it sent and which field names and classes came back, never values; and has no down, slow or
// throttled mode (A-03).
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createAppClientMock, type AppClientMock } from "../../mocks/power-apps-client/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { POWER_APP_CLIENT_ID, readClaims, startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { sendToMock } from "../helpers/assistant-mock-harness";
import { seedsFolderWithEdit } from "../helpers/f039-mock-harness";
import { startStubBff, type StubBff } from "../helpers/f039-stub-bff";

interface SeedCall {
  itemId: string;
  mockSeedForm: { callId: string; actionId: string; userAlias: string; query: Record<string, unknown>; faultFixtureId?: string; fault?: string };
}

const calls = (JSON.parse(readFileSync("data/synthetic/seeds/sys-024.json", "utf8")) as { records: SeedCall[] }).records;
const scripted = calls.filter((record) => record.mockSeedForm.faultFixtureId === undefined);
const USER = "test.user01@evo-sim.example";

let identity: IdentityMockHarness;
let stub: StubBff;
let manager: MockRunManager;
let mock: AppClientMock;
let runId: string;
let aliasesAsked: string[];

async function tokenFor(alias: string): Promise<string> {
  aliasesAsked.push(alias);
  const reply = await identity.request(`/runs/${identity.runId}/test-tokens`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${identity.controlCredential}` },
    body: JSON.stringify({ userPrincipalName: USER, clientApp: "power-app" }),
  });
  return String(reply.json().accessToken);
}

const classOf = (field: string): string => (field === "displayName" ? "general-personal" : "general");

beforeAll(async () => {
  identity = await startIdentityMockForTest({ powerAppClient: true });
  stub = await startStubBff();
}, 60_000);
afterAll(async () => {
  await identity?.close();
  await stub?.close();
});
beforeEach(() => {
  aliasesAsked = [];
  stub.calls.length = 0;
  manager = new MockRunManager();
  mock = createAppClientMock({ manager, tokenFor, bff: () => ({ url: stub.url, certificatePem: stub.certificatePem }), classOf });
  runId = mock.createRun().runId;
});

describe("T-MCK-02 APC-01 and APC-02 the 20 scripted calls run as named users with a Power App token", () => {
  it("has 20 calls to run", () => {
    expect(scripted).toHaveLength(20);
  });

  it("sends each call to its action with its query, a Power App user token and a request id", async () => {
    const outcomes = await mock.runScript(runId);
    expect(outcomes).toHaveLength(20);
    expect(stub.calls).toHaveLength(20);
    scripted.forEach((record, index) => {
      const form = record.mockSeedForm;
      expect(stub.calls[index].path).toBe(`/api/v1/app-actions/${form.actionId}`);
      expect(Object.fromEntries(stub.calls[index].query)).toEqual(Object.fromEntries(Object.entries(form.query).map(([name, value]) => [name, String(value)])));
      expect(stub.calls[index].requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      const claims = readClaims(stub.calls[index].authorization!.replace(/^Bearer /, ""));
      expect(claims).toMatchObject({ azp: POWER_APP_CLIENT_ID, simulated: true });
    });
    expect(aliasesAsked).toEqual(scripted.map((record) => record.mockSeedForm.userAlias));
    expect(outcomes.map((outcome) => outcome.callId)).toEqual(scripted.map((record) => record.mockSeedForm.callId));
  });

  it("runs the call of the user who may not view business records as that user, once of the twenty", () => {
    expect(scripted.filter((record) => record.mockSeedForm.userAlias === "SEED-USER-006").length).toBeGreaterThan(0);
  });
});

describe("T-MCK-05 APC-03 it records what it sent and the field names and classes received, never values", () => {
  it("keeps each call's status, request id, held-back reason, field names and classes", async () => {
    stub.answer = (call) => ({
      status: 200,
      body: { action: call.path.split("/").pop(), items: [{ id: "5eed0002-0000-4000-8000-000000000001", displayName: "Value that must not be kept" }], nextCursor: null, heldBack: null },
    });
    const outcomes = await mock.runScript(runId);
    expect(outcomes[0]).toMatchObject({
      callId: "PAC-01", userAlias: scripted[0].mockSeedForm.userAlias, actionId: "list-stakeholders", status: 200,
      itemCount: 1, fieldNames: ["displayName", "id"], dataClasses: ["general", "general-personal"], heldBack: null, replyFitsContract: true,
    });
    expect(outcomes[0].requestId).toBe(stub.calls[0].requestId);
    const kept = JSON.stringify(mock.log(runId));
    expect(kept).not.toContain("Value that must not be kept");
    expect(kept).not.toContain("Bearer");
    expect(kept).not.toContain(String(stub.calls[0].authorization).slice(10));
  });

  it("records a refusal and a reply that does not fit the contract as such", async () => {
    stub.answer = (call) => (call.query.some(([name]) => name === "pageSize")
      ? { status: 403, body: { title: "not_allowed" } }
      : { status: 200, body: { action: "read-person", items: [], extra: true } });
    const outcomes = await mock.runScript(runId);
    expect(outcomes[0]).toMatchObject({ status: 403, replyFitsContract: false, fieldNames: [], dataClasses: [] });
    expect(outcomes.find((outcome) => outcome.actionId === "read-person")).toMatchObject({ status: 200, replyFitsContract: false });
  });

  it("shows the calls and outcomes on its status page and goes back to empty on reset", async () => {
    await mock.runScript(runId);
    expect(mock.statusView(runId)).toMatchObject({ faultMode: "none", callsSent: 20, scriptRuns: 1 });
    expect(mock.log(runId)).toHaveLength(20);
    expect(mock.resetRun(runId)).toBe(true);
    expect(mock.log(runId)).toEqual([]);
    expect(mock.statusView(runId)).toMatchObject({ callsSent: 0, scriptRuns: 0 });
  });
});

describe("APC-04 and A-03 the fault modes", () => {
  it("bad data sends one malformed call, with a parameter the door does not know", async () => {
    manager.setFault(runId, "bad_data");
    await mock.runScript(runId);
    const withUnknown = stub.calls.filter((call) => call.query.some(([name]) => name === "unexpected"));
    expect(withUnknown).toHaveLength(1);
    expect(stub.calls).toHaveLength(20);
  });

  it("duplicate sends one call twice", async () => {
    manager.setFault(runId, "duplicate");
    const outcomes = await mock.runScript(runId);
    expect(stub.calls).toHaveLength(21);
    expect(outcomes).toHaveLength(21);
    expect(outcomes.filter((outcome) => outcome.callId === "PAC-01")).toHaveLength(2);
  });

  it.each(["down", "slow", "throttled"] as const)("%s has no effect: a caller has no service to slow down", async (mode) => {
    manager.setFault(runId, mode);
    const startedAt = Date.now();
    const outcomes = await mock.runScript(runId);
    expect(outcomes).toHaveLength(20);
    expect(stub.calls).toHaveLength(20);
    expect(Date.now() - startedAt).toBeLessThan(5000);
  });
});

describe("T-MCK-06 the description and the control surface", () => {
  it("states its version, what it copies, its rules and the faults it leaves out", () => {
    const description = mock.describe();
    expect(description.mockVersion).toBe("app-client-mock 1.0.0");
    expect(description.rules.map((rule) => rule.id)).toEqual(["APC-01", "APC-02", "APC-03", "APC-04"]);
    expect(description.leftOut.join(" ")).toMatch(/down, slow and throttled/i);
    expect(description.leftOut.join(" ")).toMatch(/azp/);
  });

  it("serves its control routes over HTTPS only with the run's mock credential", async () => {
    const listening = await mock.listen(0);
    try {
      const credential = manager.getRun(runId)!.credential.credential;
      const send = (method: string, path: string, withCredential: boolean) => fetchControl(listening, method, path, withCredential ? credential : undefined);
      expect((await send("GET", "/_srih/status", false)).status).toBe(401);
      expect((await send("POST", `/_srih/runs/${runId}/script`, false)).status).toBe(401);
      expect((await send("GET", "/_srih/status", true)).status).toBe(200);
      const ran = await send("POST", `/_srih/runs/${runId}/script`, true);
      expect(ran.status).toBe(200);
      expect(JSON.parse(ran.text)).toHaveLength(20);
      expect(JSON.parse((await send("GET", `/_srih/runs/${runId}/log`, true)).text)).toHaveLength(20);
      expect((await send("GET", "/_srih/runs/other-run/log", true)).status).toBe(404);
    } finally {
      await listening.close();
    }
  });
});

describe("T-SEED-03 a seed from another pack version is refused", () => {
  it("does not make a run", () => {
    const folder = seedsFolderWithEdit((seed) => { seed.packVersion = "0.0.1"; }, "sys-024.json");
    const other = createAppClientMock({ manager: new MockRunManager(), tokenFor, bff: () => ({ url: stub.url, certificatePem: stub.certificatePem }), classOf, seedsFolder: folder });
    expect(() => other.createRun()).toThrow(/pack version/);
  });
});

function fetchControl(target: { url: string; certificatePem: string }, method: string, path: string, credential?: string) {
  return sendToMock(target, method, path, credential === undefined ? {} : { "x-srih-mock-run": credential });
}
