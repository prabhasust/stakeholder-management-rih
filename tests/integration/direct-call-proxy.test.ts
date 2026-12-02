// Integration tests: the proxy passes calls through unchanged and injects error, throttled and slow faults.
// FR-026, SIM-DIR-02, SIM-M365-02, SIM-PRN-11, T-INT-PROXY, SC-005.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startProxy, type RunningProxy } from "../../mocks/direct-call-proxy/proxy-server";
import { settingsWith, startStandIn, type StandIn } from "../helpers/stand-in";

const CONTROL = "MOCK-TOKEN-proxy-test";
const RUN = "b".repeat(32);
const OTHER_RUN = "c".repeat(32);

let proxy: RunningProxy;
let standIn: StandIn;
const sleeps: number[] = [];

beforeEach(async () => {
  sleeps.length = 0;
  standIn = await startStandIn();
  proxy = await startProxy({
    settings: settingsWith({ identityServiceMockUrl: standIn.url }), controlCredential: CONTROL, port: 0,
    sleep: async (milliseconds) => { sleeps.push(milliseconds); },
  });
});
afterEach(async () => { await proxy.close(); await standIn.close(); });

const setFault = (mode: string, scenarioRunId = RUN) => fetch(`${proxy.url}/v1/proxy/fault`, {
  method: "PUT", headers: { authorization: `Bearer ${CONTROL}`, "content-type": "application/json" }, body: JSON.stringify({ mode, scenarioRunId }),
});
const call = (headers: Record<string, string> = { "x-scenario-run-id": RUN }) => fetch(`${proxy.url}/direct/identity/v1.0/users?top=3`, { headers });

describe("F-043 direct-call proxy", () => {
  it("FR-026 with no fault, a GET gets the stand-in's status, headers and body unchanged", async () => {
    const reply = await call();
    expect(reply.status).toBe(207);
    expect(reply.headers.get("x-stand-in")).toBe("yes");
    expect(reply.headers.get("content-type")).toBe("application/json");
    expect(await reply.json()).toEqual({ standIn: true, echoedBodyBytes: 0 });
    expect(standIn.hits[0]).toMatchObject({ method: "GET", path: "/v1.0/users?top=3" });
  });

  it("FR-026 with no fault, a POST body and the Authorization header reach the stand-in untouched", async () => {
    const reply = await fetch(`${proxy.url}/direct/identity/v1.0/things`, {
      method: "POST", headers: { authorization: "Bearer MOCK-TOKEN-user", "content-type": "application/json", "x-scenario-run-id": RUN }, body: '{"a":1}',
    });
    expect(reply.status).toBe(207);
    expect(await reply.json()).toEqual({ standIn: true, echoedBodyBytes: 7 });
    expect(standIn.hits[0].headers.authorization).toBe("Bearer MOCK-TOKEN-user");
    expect(standIn.hits[0].body).toBe('{"a":1}');
  });

  it("FR-026 the run header is not forwarded, and the request identifier is sent on", async () => {
    await call({ "x-scenario-run-id": RUN, "x-request-id": "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11" });
    expect(standIn.hits[0].headers["x-scenario-run-id"]).toBeUndefined();
    expect(standIn.hits[0].headers["x-request-id"]).toBe("0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11");
  });

  it("FR-026 the error fault gives 503 and does not reach the stand-in", async () => {
    await setFault("error");
    const reply = await call();
    expect(reply.status).toBe(503);
    expect(standIn.hits).toHaveLength(0);
  });

  it("FR-026 the throttled fault gives 429 with Retry-After 30 and does not reach the stand-in", async () => {
    await setFault("throttled");
    const reply = await call();
    expect(reply.status).toBe(429);
    expect(reply.headers.get("retry-after")).toBe("30");
    expect(standIn.hits).toHaveLength(0);
  });

  it("SIM-M365-02 the slow fault waits 10 seconds, then forwards and returns the stand-in's reply", async () => {
    await setFault("slow");
    const reply = await call();
    expect(sleeps).toEqual([10_000]);
    expect(reply.status).toBe(207);
    expect(standIn.hits).toHaveLength(1);
  });

  it("FR-026 one fault per run: setting a mode replaces the run's earlier one, and none clears it", async () => {
    await setFault("error");
    await setFault("throttled");
    expect((await call()).status).toBe(429);
    await setFault("none");
    expect((await call()).status).toBe(207);
  });

  it("FR-015 a fault applies only to calls carrying the run identifier that set it", async () => {
    await setFault("error", RUN);
    expect((await call({ "x-scenario-run-id": OTHER_RUN })).status).toBe(207);
    expect((await call({})).status).toBe(207);
    expect((await call({ "x-scenario-run-id": "not-a-run-id" })).status).toBe(207);
    expect((await call({ "x-scenario-run-id": RUN })).status).toBe(503);
  });

  it("FR-026 an upstream that is not running gives 502 upstream_unreachable", async () => {
    await standIn.close();
    const reply = await call();
    expect(reply.status).toBe(502);
    expect((await reply.json()).category).toBe("upstream_unreachable");
    standIn = await startStandIn();
  });

  it("FR-026 the identity route has 502 upstream_unreachable until the identity mock exists (F-004)", async () => {
    const bare = await startProxy({ settings: settingsWith({ identityServiceMockUrl: null }), controlCredential: CONTROL, port: 0 });
    const reply = await fetch(`${bare.url}/direct/identity/ping`);
    expect(reply.status).toBe(502);
    await bare.close();
  });
});
