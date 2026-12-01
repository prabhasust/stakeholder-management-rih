// Integration tests: reset and isolation between runs. FR-015, FR-016, NFR-003, NFR-INT-13, SIM-PRN-06,
// SIM-MCK-06, SIM-RT-06, SIM-M365-01, SIM-MCK-09, TM-14, T-INT-RESET, T-CON-ORIGIN, NV-03.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ScenarioRun } from "../../mocks/scenario-engine/run-controller";
import { bearer, buildEngineEvent, createRun } from "../helpers/mock-control-harness";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

const FIXTURE_ROOT = "tests/fixtures/f043";
const SCENARIO = "valid-scenarios/two-faults-and-items";
let simulation: Simulation;
beforeEach(async () => {
  simulation = await startSimulation();
  simulation.env.manager.intakeRegistry.register("SYS-002", "mail.send", () => ({ outcome: "accepted" }));
});
afterEach(async () => { await simulation.close(); });

const read = async (path: string, credential: string) =>
  (await fetch(`${simulation.env.mockControlUrl}${path}`, { headers: bearer(credential) })).json();

async function startSteppedRun(): Promise<ScenarioRun> {
  return (await play(simulation.env, SCENARIO, { scenarioRoot: FIXTURE_ROOT, targetProfile: "local", timingMode: "step" })).run;
}

async function playToEnd(): Promise<ScenarioRun> {
  const run = await startSteppedRun();
  await run.trigger(); await run.trigger(); await run.trigger();
  return run;
}

describe("F-043 reset", () => {
  it("FR-015 returns each mock to seed state: fault none, clock cleared, empty control view, in under 60 minutes", async () => {
    const run = await playToEnd();
    const mail = run.mockRuns().get("SYS-002")!;
    const calendar = run.mockRuns().get("SYS-021")!;
    // The run cleared its own faults at its end; this one is set from outside, as a person or another tool might.
    await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${mail.runId}/fault`, { method: "PUT", headers: bearer(mail.credential), body: JSON.stringify({ mode: "throttled" }) });
    expect((await read(`/v1/mock-runs/${mail.runId}/status`, mail.credential)).faultMode).toBe("throttled");
    expect((await read(`/v1/mock-runs/${mail.runId}/engine-events`, mail.credential)).receipts).toHaveLength(1);

    const started = Date.now();
    await run.reset();
    expect(Date.now() - started).toBeLessThan(60 * 60 * 1000);

    for (const mock of [mail, calendar]) {
      const status = await read(`/v1/mock-runs/${mock.runId}/status`, mock.credential);
      expect(status.faultMode).toBe("none");
      expect(status.simulatedClock).toBeUndefined();
      expect((await read(`/v1/mock-runs/${mock.runId}/engine-events`, mock.credential)).receipts).toEqual([]);
    }
    expect(run.status().state).toBe("reset");
  });

  it("FR-015 the end of a run clears the faults it set", async () => {
    const run = await playToEnd();
    for (const mock of run.mockRuns().values()) {
      expect((await read(`/v1/mock-runs/${mock.runId}/status`, mock.credential)).faultMode).toBe("none");
    }
  });

  it("FR-015 two runs at once never show each other's faults, clocks or items", async () => {
    const first = await playToEnd();
    const second = await startSteppedRun();
    await second.trigger();
    const secondMail = second.mockRuns().get("SYS-002")!;
    expect(first.mockRuns().get("SYS-002")!.runId).not.toBe(secondMail.runId);

    await first.reset();

    const untouched = await read(`/v1/mock-runs/${secondMail.runId}/status`, secondMail.credential);
    expect(untouched.faultMode).toBe("throttled");
    expect(untouched.simulatedClock).toBeDefined();
    expect((await read(`/v1/mock-runs/${secondMail.runId}/engine-events`, secondMail.credential)).receipts).toEqual([]);
  });

  it("FR-016 engine-played items show origin scenario-engine in the control view", async () => {
    const run = await playToEnd();
    const mail = run.mockRuns().get("SYS-002")!;
    const status = await read(`/v1/mock-runs/${mail.runId}/status`, mail.credential);
    expect(status.requestLog.some((entry: { origin: string }) => entry.origin === "scenario-engine")).toBe(true);
    expect((await read(`/v1/mock-runs/${mail.runId}/engine-events`, mail.credential)).receipts[0].origin).toBe("scenario-engine");
  });

  it("FR-016 the mock's copy of the Microsoft interface shows no engine mark", async () => {
    simulation.env.manager.intakeRegistry.register("fixed-synthetic-seed", "mail.send", () => ({ outcome: "accepted" }));
    const mock = await createRun(simulation.env.mockControlUrl);
    const posted = await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${mock.runId}/engine-events`, {
      method: "POST", headers: bearer(mock.credential), body: JSON.stringify(buildEngineEvent()),
    });
    expect(posted.status).toBe(202);
    const copy = await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${mock.runId}/operation`, { method: "POST", headers: bearer(mock.credential) });
    expect(copy.status).toBe(200);
    const text = await copy.text();
    expect(text).not.toContain("scenario-engine");
    expect(text).not.toContain("origin");
  });

  it("FR-015 a reset of a run that is still playing is refused", async () => {
    const run = await startSteppedRun();
    await expect(run.reset()).rejects.toThrow(/state/);
  });
});
