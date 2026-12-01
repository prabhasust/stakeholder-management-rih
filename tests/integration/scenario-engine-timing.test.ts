// Integration tests: timing modes through the control API. FR-004, FR-017, T-INT-STEP.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { api, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

const start = (overrides: Record<string, unknown> = {}) => api(simulation, "POST", "/v1/scenario-runs", {
  scenarioId: "samples/identity-change", environmentMode: "simulated", targetProfile: "test-only-target", ...overrides,
});

describe("F-043 timing modes", () => {
  it("FR-004 a trigger plays exactly one step in step timing mode", async () => {
    const started = await start({ timingMode: "step" });
    expect(started.body.state).toBe("waiting-for-trigger");
    expect(started.body.played).toEqual([]);
    expect(simulation.env.testOnlyTarget.received).toHaveLength(0);

    const first = await api(simulation, "POST", `/v1/scenario-runs/${started.body.runId}/trigger`);
    expect(first.status).toBe(200);
    expect(first.body.played).toHaveLength(1);
    expect(first.body.nextStepIndex).toBe(2);
    expect(simulation.env.testOnlyTarget.received).toHaveLength(1);

    await api(simulation, "POST", `/v1/scenario-runs/${started.body.runId}/trigger`);
    const last = await api(simulation, "POST", `/v1/scenario-runs/${started.body.runId}/trigger`);
    expect(last.body.state).toBe("finished");
    expect(simulation.env.testOnlyTarget.received).toHaveLength(3);
  });

  it("FR-004 a trigger outside step timing mode is 409", async () => {
    const started = await start({ timingMode: "fast" });
    const trigger = await api(simulation, "POST", `/v1/scenario-runs/${started.body.runId}/trigger`);
    expect(trigger.status).toBe(409);
  });

  it("FR-004 a trigger after the last step is 409", async () => {
    const started = await start({ scenarioId: "samples/tick", timingMode: "step" });
    await api(simulation, "POST", `/v1/scenario-runs/${started.body.runId}/trigger`);
    expect((await api(simulation, "POST", `/v1/scenario-runs/${started.body.runId}/trigger`)).status).toBe(409);
  });

  it("FR-004 a file with mode fast started in step timing mode plays in step, and the report names step", async () => {
    const started = await start({ timingMode: "step" });
    expect(started.body.timingMode).toBe("step");
    for (let count = 0; count < 3; count += 1) await api(simulation, "POST", `/v1/scenario-runs/${started.body.runId}/trigger`);
    const report = await api(simulation, "GET", `/v1/scenario-runs/${started.body.runId}/report`);
    expect(report.body.timingMode).toBe("step");
  });

  it("FR-004 the file's own timing mode is used when the starter names none, and the report names it", async () => {
    const started = await start();
    expect(started.body.timingMode).toBe("fast");
    await waitUntilFinished(started.body.runId);
    const report = await api(simulation, "GET", `/v1/scenario-runs/${started.body.runId}/report`);
    expect(report.body.timingMode).toBe("fast");
  });

  it("FR-017 environment mode simulated is accepted with live timing mode", async () => {
    const started = await start({ scenarioId: "samples/tick", timingMode: "live" });
    expect(started.status).toBe(201);
    expect(started.body.timingMode).toBe("live");
    await waitUntilFinished(started.body.runId);
  });
});

async function waitUntilFinished(runId: string): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const status = await api(simulation, "GET", `/v1/scenario-runs/${runId}`);
    if (status.body.state === "finished") return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("the run did not finish");
}
