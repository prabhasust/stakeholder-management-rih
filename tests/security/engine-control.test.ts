// Security tests for the engine's control surface: FR-017, NFR-007, SIM-ENV-04, SIM-MCK-08, NFR-INT-10,
// TM-03, TM-10, TM-12, T-SEC-TOKEN, T-SEC-ENV, T-SEC-PATH.
import { readFileSync, readdirSync, statSync } from "node:fs";
import net from "node:net";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, startSimulation, type Simulation } from "../helpers/simulation-harness";

const START = { scenarioId: "samples/tick", environmentMode: "simulated", timingMode: "fast", targetProfile: "test-only-target" };

let simulation: Simulation | undefined;
afterEach(async () => { vi.restoreAllMocks(); await simulation?.close(); simulation = undefined; });

function filesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe("F-043 engine control security", () => {
  it("TM-03 no token gets 401, a persona token gets 403, and neither changes any state", async () => {
    simulation = await startSimulation();
    expect((await api(simulation, "POST", "/v1/scenario-runs", START, null)).status).toBe(401);
    expect((await api(simulation, "POST", "/v1/scenario-runs", START, "MOCK-TOKEN-a-persona-credential")).status).toBe(403);
    expect(simulation.env.manager.runCount()).toBe(0);
    expect(simulation.env.testOnlyTarget.received).toHaveLength(0);
  });

  it("TM-03 the control token never appears in stdout, stderr, logs or reports", async () => {
    simulation = await startSimulation();
    const output: string[] = [];
    vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => { output.push(String(chunk)); return true; });
    vi.spyOn(process.stderr, "write").mockImplementation((chunk: unknown) => { output.push(String(chunk)); return true; });
    const started = await api(simulation, "POST", "/v1/scenario-runs", START);
    await api(simulation, "GET", `/v1/scenario-runs/${started.body.runId}/report`);
    await api(simulation, "GET", "/v1/scenario-runs/" + "b".repeat(32), undefined, "MOCK-TOKEN-wrong");
    vi.restoreAllMocks();
    expect(output.join("")).not.toContain(simulation.controlCredential);
    for (const path of filesUnder(simulation.folder)) expect(readFileSync(path, "utf8"), path).not.toContain(simulation.controlCredential);
  });

  it("TM-10 sandbox and live, with each timing mode, get 422 environment_mode_refused with no run created and nothing non-loopback contacted", async () => {
    simulation = await startSimulation();
    const hosts: string[] = [];
    const connect = net.Socket.prototype.connect;
    vi.spyOn(net.Socket.prototype, "connect").mockImplementation(function (this: net.Socket, ...args: unknown[]) {
      const first = args[0] as { host?: string; hostname?: string } | number | string;
      // A connection with no host goes to Node's default, localhost.
      hosts.push(typeof first === "object" ? String(first.host ?? first.hostname ?? "localhost") : String(args[1] ?? "localhost"));
      return (connect as (...inner: unknown[]) => net.Socket).apply(this, args);
    } as never);
    for (const environmentMode of ["sandbox", "live"]) {
      for (const timingMode of ["live", "fast", "step"]) {
        const refused = await api(simulation, "POST", "/v1/scenario-runs", { ...START, environmentMode, timingMode });
        expect(refused.status, `${environmentMode} ${timingMode}`).toBe(422);
        expect(refused.body).toMatchObject({ category: "environment_mode_refused", rule: "environment-mode-refused", retryable: false });
        expect(refused.body.message).toContain("only simulated");
      }
    }
    expect(simulation.env.manager.runCount()).toBe(0);
    expect(hosts.filter((host) => !["127.0.0.1", "::1", "localhost"].includes(host))).toEqual([]);
  });

  it("TM-12 a scenario ID that tries to leave tests/scenarios/ gets 400", async () => {
    simulation = await startSimulation();
    for (const scenarioId of ["../package", "samples/../../x", "%2e%2e/package", "samples/tick.yaml", "/etc/passwd"]) {
      const refused = await api(simulation, "POST", "/v1/scenario-runs", { ...START, scenarioId });
      expect(refused.status, scenarioId).toBe(400);
    }
    expect(simulation.env.manager.runCount()).toBe(0);
  });

  it("FR-017 an unknown scenario ID is 404, not a refusal", async () => {
    simulation = await startSimulation();
    expect((await api(simulation, "POST", "/v1/scenario-runs", { ...START, scenarioId: "samples/no-such-file" })).status).toBe(404);
  });
});
