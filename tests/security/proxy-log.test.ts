// Security tests: the proxy log holds metadata only. FR-028, SIM-MCK-12, TM-13, T-SEC-PROXY-LOG.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startProxy, type RunningProxy } from "../../mocks/direct-call-proxy/proxy-server";
import { settingsWith, startStandIn, type StandIn } from "../helpers/stand-in";

const CONTROL = "MOCK-TOKEN-proxy-log-control";
const RUN = "d".repeat(32);
let proxy: RunningProxy;
let standIn: StandIn;
beforeEach(async () => {
  standIn = await startStandIn();
  proxy = await startProxy({ settings: settingsWith({ identityServiceMockUrl: standIn.url }), controlCredential: CONTROL, port: 0 });
});
afterEach(async () => { await proxy.close(); await standIn.close(); });

describe("F-043 proxy log", () => {
  it("FR-028 after calls with a MOCK-TOKEN- header and a body, the log holds the service, fault and request identifier only", async () => {
    await fetch(`${proxy.url}/direct/identity/v1.0/me`, {
      method: "POST",
      headers: { authorization: "Bearer MOCK-TOKEN-caller-secret-value", "x-scenario-run-id": RUN, "x-request-id": "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", cookie: "session=abc123" },
      body: JSON.stringify({ note: "BODY-TEXT-MARKER-4471" }),
    });
    const text = JSON.stringify(proxy.log.read());
    expect(text).not.toContain("caller-secret-value");
    expect(text).not.toContain("BODY-TEXT-MARKER-4471");
    expect(text).not.toContain("session=abc123");
    expect(text).not.toContain("127.0.0.1");
    expect(text).not.toContain("v1.0/me");
    expect(proxy.log.read()[0]).toEqual({
      requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", scenarioRunId: RUN, realTime: expect.any(String),
      service: "identity", fault: "none", outcome: "forwarded", status: 207,
    });
  });

  it("FR-028 the log entry names the fault applied and the outcome fault-applied", async () => {
    await fetch(`${proxy.url}/v1/proxy/fault`, { method: "PUT", headers: { authorization: `Bearer ${CONTROL}`, "content-type": "application/json" }, body: JSON.stringify({ mode: "throttled", scenarioRunId: RUN }) });
    await fetch(`${proxy.url}/direct/identity/x`, { headers: { "x-scenario-run-id": RUN } });
    expect(proxy.log.read()[0]).toMatchObject({ fault: "throttled", outcome: "fault-applied", status: 429, scenarioRunId: RUN });
  });

  it("FR-028 a call with no run header has no scenarioRunId, and a new request identifier is made when none is sent", async () => {
    await fetch(`${proxy.url}/direct/identity/x`);
    const [entry] = proxy.log.read();
    expect(entry.scenarioRunId).toBeUndefined();
    expect(entry.requestIdentifier).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("FR-028 the log can be filtered by request identifier and keeps the latest 1000 entries", async () => {
    for (let count = 0; count < 1005; count += 1) await fetch(`${proxy.url}/direct/identity/x`);
    expect(proxy.log.read()).toHaveLength(1000);
    const [last] = proxy.log.read().slice(-1);
    expect(proxy.log.read(last.requestIdentifier)).toHaveLength(1);
  });

  it("FR-028 the log refuses an entry that carries a field the contract does not declare", () => {
    expect(() => proxy.log.record({
      requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", realTime: new Date().toISOString(), service: "identity",
      fault: "none", outcome: "forwarded", status: 200, authorization: "Bearer x",
    } as never)).toThrow(/undeclared/);
  });
});
