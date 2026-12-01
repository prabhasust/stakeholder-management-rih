// Integration tests: a probe.attempt step runs the probe and puts only its result and report id in the run report.
// FR-024, FR-025, PT-03.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { play, startSimulation, type Simulation } from "../helpers/simulation-harness";

function scenarioRoot(steps: string, expectation = ""): string {
  const root = mkdtempSync(join(tmpdir(), "f043-probe-step-"));
  mkdirSync(join(root, "samples"));
  writeFileSync(join(root, "samples", "probe.yaml"), `scenario: Probe step\nmode: fast\nsteps:\n${steps}${expectation}trace: [FR-024]\n`);
  return root;
}

const PROBE_STEP = "  - id: probe-now\n    at: Mon 09:00\n    event: probe.attempt\n";
const FAULT_STEP = "  - id: break-records\n    at: Mon 08:00\n    event: fault.set\n    system: SYS-006\n    fault: down\n";

let simulation: Simulation;
beforeEach(async () => { simulation = await startSimulation(); });
afterEach(async () => { await simulation.close(); });

describe("F-043 probe step", () => {
  it("FR-024 a probe.attempt step runs the probe at that time and the run reports pass when the probe passes", async () => {
    const root = scenarioRoot(PROBE_STEP, "expect:\n  - probe_result: pass\n");
    const { report } = await play(simulation.env, "samples/probe", { scenarioRoot: root });
    expect(report.events[0]).toMatchObject({ eventType: "probe.attempt", target: "ring-fence-probe", outcome: "played" });
    expect(report.probe?.result).toBe("pass");
    expect(report.probe?.probeReportId).toMatch(/^[a-f0-9]{32}$/);
    expect(report.result).toBe("pass");
  });

  it("FR-025 the run report holds only the probe result and the report id, no per-door detail", async () => {
    const root = scenarioRoot(PROBE_STEP);
    const { report } = await play(simulation.env, "samples/probe", { scenarioRoot: root });
    expect(Object.keys(report.probe ?? {}).sort()).toEqual(["probeReportId", "result"]);
    expect(JSON.stringify(report)).not.toMatch(/records-interface|webhook-entry-point|explicit-refusal|attempts/);
  });

  it("FR-024 a door-side fault makes the probe incomplete; the expectation is met but the run is still not a pass", async () => {
    const root = scenarioRoot(FAULT_STEP + PROBE_STEP, "expect:\n  - probe_result: incomplete\n");
    const { report } = await play(simulation.env, "samples/probe", { scenarioRoot: root });
    expect(report.probe?.result).toBe("incomplete");
    expect(report.expectations[0].outcome).toBe("pass");
    expect(report.result).toBe("incomplete");
  });

  it("FR-024 without the expectation, an incomplete probe makes the run incomplete", async () => {
    const root = scenarioRoot(FAULT_STEP + PROBE_STEP);
    const { report } = await play(simulation.env, "samples/probe", { scenarioRoot: root });
    expect(report.result).toBe("incomplete");
  });

  it("FR-024 in the local profile no door exists yet, so the probe is incomplete", async () => {
    const root = scenarioRoot(PROBE_STEP);
    const { report } = await play(simulation.env, "samples/probe", { scenarioRoot: root, targetProfile: "local" });
    expect(report.probe?.result).toBe("incomplete");
    expect(report.result).toBe("incomplete");
  });
});
