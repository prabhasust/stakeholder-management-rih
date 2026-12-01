// Contract tests for contracts/direct-call-proxy.openapi.yaml: FR-026, FR-028, NFR-007, T-CON-LIMITS.
import { afterEach, describe, expect, it } from "vitest";
import { startProxy, type RunningProxy } from "../../mocks/direct-call-proxy/proxy-server";
import { assertMatchesContract, validateAgainstContract } from "../../mocks/shared/contract-loader";
import { settingsWith, startStandIn, type StandIn } from "../helpers/stand-in";

const CONTRACT = "specs/043-scenario-engine-and-simulation/contracts/direct-call-proxy.openapi.yaml";
const CONTROL = "MOCK-TOKEN-proxy-contract-test";
const RUN = "a".repeat(32);

let proxy: RunningProxy | undefined;
let standIn: StandIn | undefined;
afterEach(async () => { await proxy?.close(); await standIn?.close(); proxy = undefined; standIn = undefined; });

async function start(operationLimit?: number): Promise<RunningProxy> {
  standIn = await startStandIn();
  proxy = await startProxy({ settings: settingsWith({ identityServiceMockUrl: standIn.url }), controlCredential: CONTROL, port: 0, operationLimit });
  return proxy;
}

const control = (running: RunningProxy, method: string, path: string, body?: unknown, credential: string | null = CONTROL) =>
  fetch(`${running.url}${path}`, {
    method, headers: { "content-type": "application/json", ...(credential ? { authorization: `Bearer ${credential}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

describe("F-043 direct-call proxy contract", () => {
  it("FR-026 the control operations return the declared bodies", async () => {
    const running = await start();
    expect((await control(running, "PUT", "/v1/proxy/fault", { mode: "throttled", scenarioRunId: RUN })).status).toBe(204);
    const status = await (await control(running, "GET", "/v1/proxy/status")).json();
    assertMatchesContract(CONTRACT, "ProxyStatus", status);
    expect(status).toEqual({ faults: [{ scenarioRunId: RUN, mode: "throttled" }], services: ["identity"] });
    await fetch(`${running.url}/direct/identity/ping`, { headers: { "x-scenario-run-id": RUN } });
    const log = await (await control(running, "GET", "/v1/proxy/log")).json();
    assertMatchesContract(CONTRACT, "ProxyLog", log);
    expect(log.entries).toHaveLength(1);
  });

  it("FR-026 an undeclared property in the fault body is refused with 400", async () => {
    const running = await start();
    const refused = await control(running, "PUT", "/v1/proxy/fault", { mode: "error", scenarioRunId: RUN, extra: 1 });
    expect(refused.status).toBe(400);
    assertMatchesContract(CONTRACT, "Error", await refused.json());
    expect((await control(running, "PUT", "/v1/proxy/fault", { mode: "down", scenarioRunId: RUN })).status).toBe(400);
  });

  it("NFR-007 no token gets 401 and another mock credential gets 403, with the declared error", async () => {
    const running = await start();
    const none = await control(running, "GET", "/v1/proxy/status", undefined, null);
    expect(none.status).toBe(401);
    assertMatchesContract(CONTRACT, "Error", await none.json());
    const other = await control(running, "GET", "/v1/proxy/status", undefined, "MOCK-TOKEN-someone-else");
    expect(other.status).toBe(403);
    assertMatchesContract(CONTRACT, "Error", await other.json());
    expect((await control(running, "GET", "/v1/proxy/status", undefined, "not-a-mock-token")).status).toBe(401);
  });

  it("NFR-007 the 101st control call to one operation in a minute gets 429 with Retry-After", async () => {
    const running = await start();
    for (let count = 0; count < 100; count += 1) expect((await control(running, "GET", "/v1/proxy/status")).status).toBe(200);
    const limited = await control(running, "GET", "/v1/proxy/status");
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    assertMatchesContract(CONTRACT, "Error", await limited.json());
  });

  it("NFR-007 a control body over 1 KB is refused", async () => {
    const running = await start();
    const refused = await control(running, "PUT", "/v1/proxy/fault", { mode: "error", scenarioRunId: RUN, padding: "x".repeat(2000) });
    expect(refused.status).toBe(400);
  });

  it("FR-028 a ProxyLogEntry holds only the declared fields", async () => {
    const running = await start();
    await fetch(`${running.url}/direct/identity/ping`, { headers: { authorization: "Bearer MOCK-TOKEN-user", "x-scenario-run-id": RUN } });
    const [entry] = running.log.read();
    expect(validateAgainstContract(CONTRACT, "ProxyLogEntry", entry)).toEqual([]);
    expect(validateAgainstContract(CONTRACT, "ProxyLogEntry", { ...entry, headers: {} })).not.toEqual([]);
  });

  it("FR-026 a method other than GET and POST gets 405 method_not_allowed and is logged as refused", async () => {
    const running = await start();
    const refused = await fetch(`${running.url}/direct/identity/ping`, { method: "DELETE" });
    expect(refused.status).toBe(405);
    expect((await refused.json()).category).toBe("method_not_allowed");
    expect(running.log.read()[0]).toMatchObject({ outcome: "refused", status: 405 });
  });

  it("FR-026 a call body over 1 MB gets 413", async () => {
    const running = await start();
    const refused = await fetch(`${running.url}/direct/identity/ping`, { method: "POST", body: "x".repeat(1024 * 1024 + 1) });
    expect(refused.status).toBe(413);
    assertMatchesContract(CONTRACT, "Error", await refused.json());
  });
});
