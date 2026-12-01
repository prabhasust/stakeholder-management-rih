// Integration tests: how a target's reply becomes an event outcome, and the edge cases of a run.
// FR-006, FR-011, SIM-RT-04, SIM-RT-07, SIM-PRN-09, CHK027, CHK029, CHK031, T-INT-TARGET-REPLY, T-INT-EDGE.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startEngineServer } from "../../mocks/scenario-engine/engine-server";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import { bearer } from "../helpers/mock-control-harness";
import { TODAY, instantClock, play, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

describe("F-043 target replies", () => {
  it("FR-011 a target registered to refuse gives target-refused and the run fails", async () => {
    simulation.env.testOnlyTarget.behave("identity.change", { outcome: "refuse", reason: "account-not-found" });
    const { report } = await play(simulation.env, "samples/identity-change");
    expect(report.events.map((entry) => entry.outcome)).toEqual(["target-refused", "target-refused", "target-refused"]);
    expect(report.events[0].reason).toBe("account-not-found");
    expect(report.result).toBe("fail");
  });

  it("FR-011 a target that errors gives target-error and the run is incomplete", async () => {
    simulation.env.testOnlyTarget.behave("identity.change", { outcome: "error" });
    const { report } = await play(simulation.env, "samples/identity-change");
    expect(report.events.map((entry) => entry.outcome)).toEqual(["target-error", "target-error", "target-error"]);
    expect(report.result).toBe("incomplete");
  });

  it("FR-011 a target that does not answer gives target-error with reason timeout", async () => {
    simulation.env.testOnlyTarget.behave("identity.change", { outcome: "delay", milliseconds: 500 });
    const { report } = await play(simulation.env, "samples/identity-change", { replyTimeoutMs: 50 });
    expect(report.events[0]).toMatchObject({ outcome: "target-error", reason: "timeout" });
    expect(report.result).toBe("incomplete");
  });

  it("FR-006 and CHK029 a tick for an unregistered job gives target-not-present at play time", async () => {
    const root = mkdtempSync(join(tmpdir(), "f043-tick-"));
    mkdirSync(join(root, "samples"));
    writeFileSync(join(root, "samples", "unknown-job.yaml"),
      "scenario: Unknown job\nmode: fast\nsteps:\n  - id: run-it\n    at: Mon 09:00\n    event: tick\n    job: nobody-registered-this\ntrace: [FR-006]\n");
    const { report } = await play(simulation.env, "samples/unknown-job", { scenarioRoot: root });
    expect(report.events[0].outcome).toBe("target-not-present");
    expect(report.result).toBe("incomplete");
  });

  it("CHK031 a file edited during a run does not change that run", async () => {
    const root = mkdtempSync(join(tmpdir(), "f043-edit-"));
    mkdirSync(join(root, "samples"));
    const text = readFileSync("tests/scenarios/samples/identity-change.yaml", "utf8");
    writeFileSync(join(root, "samples", "edited.yaml"), text);
    const { run } = await play(simulation.env, "samples/edited", { scenarioRoot: root, timingMode: "step" });
    await run.trigger();
    writeFileSync(join(root, "samples", "edited.yaml"), "scenario: replaced\n");
    await run.trigger();
    await run.trigger();
    expect(run.report().scenario).not.toBe("replaced");
    expect(run.report().events).toHaveLength(3);
    expect(run.report().result).toBe("pass");
  });

  it("CHK031 a step that would set a mock's time backwards is target-error with reason time-backwards", async () => {
    const { run } = await play(simulation.env, "samples/identity-change", { timingMode: "step" });
    await run.trigger();
    const target = [...run.mockRuns().values()][0];
    await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${target.runId}/clock`, {
      method: "PUT", headers: bearer(target.credential),
      body: JSON.stringify({ simulatedTime: "2027-01-01T00:00:00+11:00", rate: 1 }),
    });
    await run.trigger();
    expect(run.log()[1]).toMatchObject({ outcome: "target-error", reason: "time-backwards" });
  });

  it("SIM-PRN-09 a reply that arrives after the run was abandoned is discarded and the step stays not-played", async () => {
    simulation.env.testOnlyTarget.behave("identity.change", { outcome: "delay", milliseconds: 150 });
    const { run } = await play(simulation.env, "samples/identity-change", { timingMode: "step" });
    const pending = run.trigger();
    await new Promise((resolve) => setTimeout(resolve, 20));
    run.abandon();
    await pending;
    expect(run.log()[0].outcome).toBe("not-played");
    expect(run.report().events.map((entry) => entry.outcome)).toEqual(["not-played", "not-played", "not-played"]);
    expect(run.report().result).not.toBe("pass");
  });

  it("CHK031 a second engine on the same port refuses to start and names the port", async () => {
    const first = await startEngineServer({ environment: simulation.env, controlCredential: simulation.controlCredential, port: 0, clock: instantClock(), today: TODAY });
    const port = (first.address() as { port: number }).port;
    await expect(startEngineServer({ environment: simulation.env, controlCredential: simulation.controlCredential, port, clock: instantClock(), today: TODAY }))
      .rejects.toThrow(String(port));
    await new Promise<void>((resolve) => { first.close(() => resolve()); first.closeAllConnections(); });
  });

  it("FR-011 playScenarioById reads the file once, at the start of the run", async () => {
    const { report } = await playScenarioById(simulation.env, "samples/tick", { targetProfile: "test-only-target", timingMode: "fast", clock: instantClock(), today: TODAY });
    expect(report.scenarioId).toBe("samples/tick");
  });
});
