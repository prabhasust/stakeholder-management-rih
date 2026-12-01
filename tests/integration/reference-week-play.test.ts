// Integration test: the reference week plays all 60 events to a pass when the clock does not wait. NFR-001, SC-002, NV-01.
// The real half hour is measured by the opt-in `npm run scenario:reference-week`, not here.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

let simulation: Simulation;
// Replayed without waiting, 60 events send far more than 100 clock calls in a minute; the real half hour spreads them out.
beforeEach(async () => { simulation = await startSimulation({ mockControlOperationLimit: 10_000 }); });
afterEach(async () => { await simulation.close(); });

describe("F-043 reference week played", () => {
  it("NFR-001 plays 60 events, every one played, and the run is a pass", async () => {
    const { report } = await play(simulation.env, "performance/reference-week", { today: new Date("2026-12-07T09:00:00+11:00") });
    expect(report.events).toHaveLength(60);
    const notPlayed = report.events.filter((entry) => entry.outcome !== "played").map((entry) => `${entry.eventType} ${entry.outcome} ${entry.reason ?? ""}`);
    expect([...new Set(notPlayed)]).toEqual([]);
    expect(report.result).toBe("pass");
    expect(report.probe?.result).toBe("pass");
  });

  it("NFR-001 leaves no fault set when it ends", async () => {
    const { run } = await play(simulation.env, "performance/reference-week", { today: new Date("2026-12-07T09:00:00+11:00") });
    for (const mock of run.mockRuns().values()) {
      const status = await (await fetch(`${simulation.env.mockControlUrl}/v1/mock-runs/${mock.runId}/status`, { headers: { authorization: `Bearer ${mock.credential}` } })).json();
      expect(status.faultMode).toBe("none");
    }
  });
});
