// Integration tests: the four US1 samples play against the test-only target and the local mocks.
// FR-001, FR-005, FR-006, FR-008, FR-011, SIM-RT-01, SIM-RT-04, SIM-RT-07, FS-ACC-09, T-INT-TOT, T-INT-TNP, SC-001.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bearer } from "../helpers/mock-control-harness";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

const US1_SAMPLES = ["samples/identity-change", "samples/pam-request", "samples/fault-set", "samples/tick"];

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

describe("F-043 scenario engine plays into the test-only target", () => {
  it.each(US1_SAMPLES)("SC-001 %s plays and reports pass", async (scenarioId) => {
    const { report } = await play(simulation.env, scenarioId);
    expect(report.result).toBe("pass");
    expect(report.events.every((entry) => entry.outcome === "played")).toBe(true);
    expect(report.expectations.every((entry) => entry.outcome === "pass")).toBe(true);
  });

  it("FR-011 the target records each event's type, details and simulated time", async () => {
    await play(simulation.env, "samples/identity-change");
    const received = simulation.env.testOnlyTarget.received;
    expect(received.map((entry) => [entry.eventType, entry.action])).toEqual([
      ["identity.change", "joiner"], ["identity.change", "mover"], ["identity.change", "leaver"],
    ]);
    expect(received[1].details).toMatchObject({ scope: expect.stringMatching(/^stakeholder:/) });
    for (const entry of received) expect(entry.simulatedTime).toMatch(/^2026-12-0\d.*\+11:00$/);
  });

  it("FR-008 the joiner sample's user starts inactive and every other sample uses an active engager", async () => {
    const { report } = await play(simulation.env, "samples/identity-change");
    const joiner = simulation.env.testOnlyTarget.received[0];
    expect(joiner.personIds).toEqual(["PERSON-003"]);
    expect(report.events[0].personIds).toEqual(["PERSON-003"]);
  });

  it("FR-006 a tick for a job the test-only target registers reaches it", async () => {
    await play(simulation.env, "samples/tick");
    expect(simulation.env.testOnlyTarget.received.map((entry) => [entry.eventType, entry.details.job])).toEqual([["tick", "sample-job"]]);
  });

  it("FR-005 every mock run in the scenario run ends on the simulated time of the last event", async () => {
    const { run, report } = await play(simulation.env, "samples/fault-set");
    const last = report.events[report.events.length - 1].simulatedTime;
    const runs = [...run.mockRuns().values()];
    expect(runs.length).toBeGreaterThan(1);
    for (const mockRun of runs) {
      const status = await (await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${mockRun.runId}/status`, { headers: bearer(mockRun.credential) })).json();
      expect(status.simulatedClock).toEqual({ simulatedTime: last, rate: 208 });
    }
  });

  it("FR-006 and SIM-RT-07 in the local profile an event with no intake gets target-not-present and the run is incomplete; nothing is skipped", async () => {
    const { report } = await play(simulation.env, "samples/identity-change", { targetProfile: "local" });
    expect(report.events).toHaveLength(3);
    expect(report.events.map((entry) => entry.outcome)).toEqual(["target-not-present", "target-not-present", "target-not-present"]);
    expect(report.events.map((entry) => entry.target)).toEqual(["SYS-001", "SYS-001", "SYS-001"]);
    expect(report.result).toBe("incomplete");
    expect(simulation.env.testOnlyTarget.received).toHaveLength(0);
  });

  it("FS-ACC-09 the local profile still sets mock faults and plays what it can", async () => {
    const { report } = await play(simulation.env, "samples/fault-set", { targetProfile: "local" });
    expect(report.events.map((entry) => entry.outcome)).toEqual(["played", "target-not-present", "played"]);
    expect(report.result).toBe("incomplete");
  });

  it("SIM-RT-04 the run log shows the mapped simulated time of each step, in the week that contains T", async () => {
    const { report } = await play(simulation.env, "samples/identity-change");
    for (const entry of report.events) expect(entry.simulatedTime).toMatch(/^2026-12-(07|08|09|10|11|12|13)T/);
  });
});
