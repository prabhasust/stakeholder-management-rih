// Contract tests for contracts/scenario-engine.openapi.yaml: FR-013, NFR-005, NFR-007, NFR-INT-11, SIM-PRN-08,
// T-CON-RPT, T-CON-LIMITS-FILE, T-CON-LIMITS, NV-05, NV-07.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { assertMatchesContract } from "../../mocks/shared/contract-loader";
import { PACK_VERSION } from "../helpers/pack-config";
import { api, startSimulation, type Simulation } from "../helpers/simulation-harness";

const CONTRACT = "specs/043-scenario-engine-and-simulation/contracts/scenario-engine.openapi.yaml";
const START = { scenarioId: "samples/tick", environmentMode: "simulated", timingMode: "step", targetProfile: "test-only-target" };

let simulation: Simulation | undefined;
afterEach(async () => { await simulation?.close(); simulation = undefined; });

describe("F-043 scenario engine contract", () => {
  it("FR-013 start, trigger, status, abandon, log, report and reset return the declared bodies", async () => {
    simulation = await startSimulation();
    const started = await api(simulation, "POST", "/v1/scenario-runs", START);
    expect(started.status).toBe(201);
    assertMatchesContract(CONTRACT, "RunStatus", started.body);
    const runId = started.body.runId as string;

    const early = await api(simulation, "GET", `/v1/scenario-runs/${runId}/report`);
    expect(early.status).toBe(409);
    assertMatchesContract(CONTRACT, "Error", early.body);

    const triggered = await api(simulation, "POST", `/v1/scenario-runs/${runId}/trigger`);
    expect(triggered.status).toBe(200);
    assertMatchesContract(CONTRACT, "RunStatus", triggered.body);
    expect(triggered.body.state).toBe("finished");

    const status = await api(simulation, "GET", `/v1/scenario-runs/${runId}`);
    assertMatchesContract(CONTRACT, "RunStatus", status.body);
    const log = await api(simulation, "GET", `/v1/scenario-runs/${runId}/log`);
    assertMatchesContract(CONTRACT, "RunLog", log.body);
    expect(log.body.entries).toHaveLength(1);

    const report = await api(simulation, "GET", `/v1/scenario-runs/${runId}/report`);
    expect(report.status).toBe(200);
    assertMatchesContract(CONTRACT, "RunReport", report.body);
    expect(report.body).toMatchObject({
      scenarioId: "samples/tick", timingMode: "step", environmentMode: "simulated", targetProfile: "test-only-target",
      marker: "SIMULATED DATA", evidenceLabel: "early warning, not evidence", result: "pass",
    });
    expect(report.body.packVersion).toBe(PACK_VERSION);

    const reset = await api(simulation, "POST", `/v1/scenario-runs/${runId}/reset`);
    expect(reset.status).toBe(204);
  });

  it("FR-013 abandon returns the declared status and the report is then available", async () => {
    simulation = await startSimulation();
    const started = await api(simulation, "POST", "/v1/scenario-runs", { ...START, scenarioId: "samples/identity-change" });
    const runId = started.body.runId as string;
    const abandoned = await api(simulation, "POST", `/v1/scenario-runs/${runId}/abandon`);
    expect(abandoned.status).toBe(200);
    assertMatchesContract(CONTRACT, "RunStatus", abandoned.body);
    expect(abandoned.body.state).toBe("abandoned");
    const report = await api(simulation, "GET", `/v1/scenario-runs/${runId}/report`);
    assertMatchesContract(CONTRACT, "RunReport", report.body);
    expect(report.body.result).not.toBe("pass");
  });

  it("NFR-007 answers 401 with no credential and 403 with another mock credential", async () => {
    simulation = await startSimulation();
    expect((await api(simulation, "POST", "/v1/scenario-runs", START, null)).status).toBe(401);
    expect((await api(simulation, "POST", "/v1/scenario-runs", START, "not-a-mock-token")).status).toBe(401);
    const other = await api(simulation, "POST", "/v1/scenario-runs", START, "MOCK-TOKEN-someone-else");
    expect(other.status).toBe(403);
    assertMatchesContract(CONTRACT, "Error", other.body);
  });

  it("NFR-007 the 101st call to one operation in a minute gets 429 with Retry-After", async () => {
    simulation = await startSimulation();
    for (let count = 0; count < 100; count += 1) expect((await api(simulation, "GET", "/v1/scenario-runs/" + "a".repeat(32))).status).toBe(404);
    const limited = await api(simulation, "GET", "/v1/scenario-runs/" + "a".repeat(32));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    assertMatchesContract(CONTRACT, "Error", limited.body);
  });

  it("NFR-007 refuses a control body over 4 KB and an undeclared property", async () => {
    simulation = await startSimulation();
    const big = await api(simulation, "POST", "/v1/scenario-runs", { ...START, note: "x".repeat(5000) });
    expect([400, 413]).toContain(big.status);
    const extra = await api(simulation, "POST", "/v1/scenario-runs", { ...START, extra: true });
    expect(extra.status).toBe(400);
  });

  it("NFR-007 refuses a file over 64 KB, over 500 steps or over 200 expectations before any event plays", async () => {
    const root = mkdtempSync(join(tmpdir(), "f043-limits-"));
    mkdirSync(join(root, "samples"));
    const step = "  - at: Mon 09:00\n    event: tick\n    job: sample-job\n";
    writeFileSync(join(root, "samples", "too-big.yaml"), `scenario: big\nmode: fast\nsteps:\n${step}trace: [FR-002]\n# ${"x".repeat(65 * 1024)}\n`);
    writeFileSync(join(root, "samples", "too-many-steps.yaml"), `scenario: many\nmode: fast\nsteps:\n${step.repeat(501)}trace: [FR-002]\n`);
    writeFileSync(join(root, "samples", "too-many-expectations.yaml"), `scenario: many\nmode: fast\nsteps:\n${step}expect:\n${"  - probe_result: pass\n".repeat(201)}trace: [FR-002]\n`);
    simulation = await startSimulation({ scenarioRoot: root });
    for (const scenarioId of ["samples/too-big", "samples/too-many-steps", "samples/too-many-expectations"]) {
      const refused = await api(simulation, "POST", "/v1/scenario-runs", { ...START, scenarioId });
      expect(refused.status, scenarioId).toBe(422);
      assertMatchesContract(CONTRACT, "Refusal", refused.body);
      expect(refused.body.category).toBe("scenario_refused");
    }
    expect(simulation.env.testOnlyTarget.received).toHaveLength(0);
  });

  it("FR-013 the health operation needs no credential and names the four parts", async () => {
    simulation = await startSimulation();
    const health = await api(simulation, "GET", "/v1/health", undefined, null);
    expect(health.status).toBe(200);
    assertMatchesContract(CONTRACT, "Health", health.body);
    expect(health.body.components.map((component: { name: string }) => component.name).sort()).toEqual(
      ["government-side", "ring-fence-probe", "scenario-engine", "test-only-target"],
    );
  });
});
