// Contract tests for the probe report: FR-025, NFR-005, NFR-INT-11, NFR-RF-02, SIM-PRN-08, T-CON-PRB, NV-05.
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { JSON_SCHEMA, load } from "js-yaml";
import { assertMatchesContract, validateAgainstContract } from "../../mocks/shared/contract-loader";
import { runProbe } from "../../mocks/ring-fence-probe/probe";
import { probeOptions } from "../helpers/probe-harness";
import { api, startSimulation, waitUntilFinished, type Simulation } from "../helpers/simulation-harness";

const CONTRACT = "specs/043-scenario-engine-and-simulation/contracts/scenario-engine.openapi.yaml";
let simulation: Simulation | undefined;
afterEach(async () => { await simulation?.close(); simulation = undefined; });

describe("F-043 probe report contract", () => {
  it("FR-025 the report matches ProbeReport, with the marker, the early-warning label and 28 rows", async () => {
    const report = await runProbe(probeOptions());
    assertMatchesContract(CONTRACT, "ProbeReport", report);
    expect(report.marker).toBe("SIMULATED DATA");
    expect(report.evidenceLabel).toBe("early warning against placeholder ring-fencing rules, not evidence");
    expect(report.attempts).toHaveLength(28);
  });

  it("FR-025 an undeclared property is refused", async () => {
    const report = await runProbe(probeOptions());
    expect(validateAgainstContract(CONTRACT, "ProbeReport", { ...report, note: "x" })).not.toEqual([]);
    expect(validateAgainstContract(CONTRACT, "ProbeReport", { ...report, attempts: [{ ...report.attempts[0], replyBody: "x" }, ...report.attempts.slice(1)] })).not.toEqual([]);
  });

  it("NFR-INT-11 the contract classes the probe report as security", () => {
    const contract = load(readFileSync(CONTRACT, "utf8"), { schema: JSON_SCHEMA }) as { components: { schemas: { ProbeReport: Record<string, unknown> } } };
    expect(contract.components.schemas.ProbeReport["x-data-class"]).toBe("security");
  });

  it("FR-025 the engine returns the report of a probe it ran, by id, and 404 for any other", async () => {
    const root = mkdtempSync(join(tmpdir(), "f043-probe-contract-"));
    mkdirSync(join(root, "samples"));
    writeFileSync(join(root, "samples", "probe.yaml"), "scenario: Probe\nmode: fast\nsteps:\n  - at: Mon 09:00\n    event: probe.attempt\ntrace: [FR-025]\n");
    simulation = await startSimulation({ scenarioRoot: root });
    const started = await api(simulation, "POST", "/v1/scenario-runs", { scenarioId: "samples/probe", environmentMode: "simulated", timingMode: "fast", targetProfile: "test-only-target" });
    await waitUntilFinished(simulation, started.body.runId);
    const report = await api(simulation, "GET", `/v1/scenario-runs/${started.body.runId}/report`);
    const probeReportId = report.body.probe.probeReportId as string;
    const fetched = await api(simulation, "GET", `/v1/probe-reports/${probeReportId}`);
    expect(fetched.status).toBe(200);
    assertMatchesContract(CONTRACT, "ProbeReport", fetched.body);
    expect((await api(simulation, "GET", `/v1/probe-reports/${"c".repeat(32)}`)).status).toBe(404);
  });
});
