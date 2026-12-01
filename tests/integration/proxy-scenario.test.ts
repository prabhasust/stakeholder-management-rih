// Integration tests: scenario steps drive the proxy. FR-007, FR-015, FR-026, TM-15, T-INT-TWO-RUNS (proxy part).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { startSimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { JobTriggerRegistry } from "../../mocks/scenario-engine/target-map";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

const FIXTURES = "tests/fixtures/f043";
let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation({ identityStandIn: true }); });
afterEach(async () => { await simulation.close(); });

const directCall = (headers: Record<string, string> = {}) => fetch(`${simulation.env.proxyUrl}/direct/identity/ping`, { headers });
const asRun = (runId: string) => ({ "x-scenario-run-id": runId });
const stepped = (scenarioId: string) => play(simulation.env, `valid-scenarios/${scenarioId}`, { scenarioRoot: FIXTURES, timingMode: "step" });
const proxyFaults = async () => (await (await fetch(`${simulation.env.proxyUrl}/v1/proxy/status`, {
  headers: { authorization: `Bearer ${simulation.controlCredential}` },
})).json()).faults as Array<{ scenarioRunId: string; mode: string }>;

describe("F-043 proxy faults from a scenario", () => {
  it("FR-007 a fault.set step applies the fault until the clear step", async () => {
    const { run } = await stepped("proxy-set-clear");
    expect((await directCall(asRun(run.runId))).status).toBe(207);
    await run.trigger();
    const throttled = await directCall(asRun(run.runId));
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get("retry-after")).toBe("30");
    await run.trigger();
    expect((await directCall(asRun(run.runId))).status).toBe(207);
  });

  it("FR-007 the end of the run clears a proxy fault the scenario left set", async () => {
    const { run } = await stepped("proxy-set-only");
    await run.trigger();
    expect((await directCall(asRun(run.runId))).status).toBe(503);
    await run.trigger();
    await run.whenFinished();
    expect((await directCall(asRun(run.runId))).status).toBe(207);
    expect(await proxyFaults()).toEqual([]);
  });

  it("FR-015 run A's throttled faults only calls carrying A's run header; B's own fault.set is accepted", async () => {
    const runA = (await stepped("proxy-set-clear")).run;
    const runB = (await stepped("proxy-set-only")).run;
    await runA.trigger();
    expect((await directCall(asRun(runA.runId))).status).toBe(429);
    expect((await directCall(asRun(runB.runId))).status).toBe(207);
    expect((await directCall()).status).toBe(207);

    await runB.trigger();
    expect(runB.log()[0].outcome).toBe("played");
    expect(runB.status().state).toBe("waiting-for-trigger");
    expect((await directCall(asRun(runB.runId))).status).toBe(503);
    expect((await directCall(asRun(runA.runId))).status).toBe(429);
    expect((await directCall()).status).toBe(207);
  });

  it("FR-015 abandoning a run and resetting it release the run's proxy fault", async () => {
    const { run } = await stepped("proxy-set-only");
    await run.trigger();
    expect(await proxyFaults()).toEqual([{ scenarioRunId: run.runId, mode: "error" }]);
    await run.abandon();
    expect(await proxyFaults()).toEqual([]);
    await run.reset();
    expect(await proxyFaults()).toEqual([]);
    expect((await directCall(asRun(run.runId))).status).toBe(207);
  });

  it("FR-009 a user.action direct-call step reaches the proxy as the named user, carrying that user's credential and the run header", async () => {
    const { run, report } = await play(simulation.env, "valid-scenarios/proxy-direct-call", { scenarioRoot: FIXTURES });
    expect(report.events[0]).toMatchObject({ outcome: "played", eventType: "user.action", action: "direct-call", target: "direct-call-proxy" });
    const user = run.mockRuns().get("test-only-target|MOCK-PERSON-002")!;
    const hit = simulation.standIn!.hits[0];
    expect(hit.headers.authorization).toBe(`Bearer ${user.credential}`);
    expect(hit.headers.authorization).not.toContain(simulation.controlCredential);
    expect(simulation.env.proxyLog().read()[0]).toMatchObject({ service: "identity", scenarioRunId: run.runId, outcome: "forwarded", status: 207 });
    expect(report.expectations[0].outcome).toBe("pass");
    expect(report.result).toBe("pass");
  });

  it("FR-026 the sample expects 429 with a retry time and passes", async () => {
    const { report } = await play(simulation.env, "samples/proxy-faults");
    expect(report.expectations[0]).toMatchObject({ kind: "direct_call_reply", outcome: "pass" });
    expect(report.result).toBe("pass");
  });

  it("FR-026 without a proxy running, a direct-call step is target-not-present", async () => {
    const bare = await startSimulationEnvironment({
      outputFolder: simulation.folder, intakeRegistry: new EngineIntakeRegistry(), localJobs: new JobTriggerRegistry(), proxy: false,
    });
    const { report } = await play(bare, "valid-scenarios/proxy-direct-call", { scenarioRoot: FIXTURES });
    expect(report.events[0]).toMatchObject({ outcome: "target-not-present", reason: "proxy-not-running" });
    await bare.close();
  });
});
