// Test helper for F-043: starts the whole local simulation (mock control, test-only target, engine server) on free
// loopback ports with a temporary output folder, and plays scenarios with a clock that does not wait.
import { mkdtempSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { startEngineServer } from "../../mocks/scenario-engine/engine-server";
import { JobTriggerRegistry } from "../../mocks/scenario-engine/target-map";
import { startSimulationEnvironment, type SimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { playScenarioById, type PlayOptions, type ScenarioRun } from "../../mocks/scenario-engine/run-controller";
import type { RunReport } from "../../mocks/scenario-engine/types";
import type { TimingClock } from "../../mocks/scenario-engine/timing";
import { settingsWith, startStandIn, type StandIn } from "./stand-in";

export interface Simulation {
  env: SimulationEnvironment;
  folder: string;
  engineUrl: string;
  controlCredential: string;
  /** The identity service stand-in the proxy forwards to, when the test asked for one. */
  standIn?: StandIn;
  close: () => Promise<void>;
}

/** A clock whose waits finish at once, so a scenario that spans a simulated week plays in milliseconds. */
export function instantClock(): TimingClock {
  let real = Date.now();
  return {
    now: () => real,
    waitUntil: async (when) => { if (when > real) real = when; },
  };
}

/** Wednesday 2026-12-09 10:00 in Canberra: the week of Mon 2026-12-07, no daylight-saving change. */
export const TODAY = new Date("2026-12-09T10:00:00+11:00");

export async function startSimulation(
  options: { scenarioRoot?: string; operationLimit?: number; identityStandIn?: boolean; mockControlOperationLimit?: number } = {},
): Promise<Simulation> {
  const folder = mkdtempSync(join(tmpdir(), "f043-sim-"));
  const standIn = options.identityStandIn ? await startStandIn() : undefined;
  // A registry and job list of its own, so nothing a test registers leaks into another test.
  const env = await startSimulationEnvironment({
    outputFolder: folder, intakeRegistry: new EngineIntakeRegistry(), localJobs: new JobTriggerRegistry(),
    settings: standIn ? settingsWith({ identityServiceMockUrl: standIn.url }) : undefined,
    mockControlOperationLimit: options.mockControlOperationLimit,
  });
  const controlCredential = env.controlCredential;
  const engine = await startEngineServer({
    environment: env, controlCredential, port: 0, clock: instantClock(), today: TODAY,
    scenarioRoot: options.scenarioRoot, operationLimit: options.operationLimit,
  });
  const port = (engine.address() as AddressInfo).port;
  return {
    env, folder, controlCredential, standIn, engineUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      await new Promise<void>((resolve) => { engine.close(() => resolve()); engine.closeAllConnections(); });
      await env.close();
      await standIn?.close();
    },
  };
}

export async function api(
  simulation: Simulation, method: string, path: string, body?: unknown, credential: string | null = simulation.controlCredential,
): Promise<{ status: number; body: any; headers: Headers }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const response = await fetch(`${simulation.engineUrl}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(credential ? { authorization: `Bearer ${credential}` } : {}) },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined, headers: response.headers };
}

/** Waits (by asking the engine) until a run started through the API has ended. */
export async function waitUntilFinished(simulation: Simulation, runId: string): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const status = await api(simulation, "GET", `/v1/scenario-runs/${runId}`);
    if (["finished", "abandoned", "stopped"].includes(status.body.state)) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("the run did not finish");
}

/** Plays one scenario file to its end against the simulation, as the CLI does. */
export async function play(
  env: SimulationEnvironment, scenarioId: string, options: PlayOptions = {},
): Promise<{ run: ScenarioRun; report: RunReport }> {
  return playScenarioById(env, scenarioId, { targetProfile: "test-only-target", timingMode: "fast", clock: instantClock(), today: TODAY, ...options });
}
