// Tenant-free local start for FR-012 and SC-003.
import { chmodSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { createFlowsMock } from "../mocks/flows/server";
import { startProxy } from "../mocks/direct-call-proxy/proxy-server";
import { probeReady } from "../mocks/ring-fence-probe/probe";
import { loadSimulationSettings, type SimulationSettings } from "../mocks/scenario-engine/environment-guard";
import { startEngineServer } from "../mocks/scenario-engine/engine-server";
import { startSimulationEnvironment, type SimulationEnvironment } from "../mocks/scenario-engine/local-environment";
import { loadMockControlContract, loadMockControlExtensionContract } from "../mocks/shared/contract-loader";
import { createMockControlServer } from "../mocks/shared/mock-control-server";
import { MockRunManager } from "../mocks/shared/run-manager";
export interface PlaceholderResult {
  name: string;
  success: boolean;
}

/** Runs one placeholder and reports its identifiable result to standard error. */
export function runPlaceholder(name: string, run: () => boolean): PlaceholderResult {
  let success = false;
  try {
    success = run();
  } catch {
    success = false;
  }
  const result = success ? "success" : "failure";
  process.stderr.write(`local-start: placeholder=${name} result=${result}\n`);
  return { name, success };
}

/** Attempts all supplied runnable placeholders and reports overall success. */
export function startLocalPlaceholders(placeholders: Array<{ name: string; run: () => boolean }>): boolean {
  if (placeholders.length === 0) {
    process.stderr.write("local-start: runnable-placeholders=none\n");
    return true;
  }

  let allSucceeded = true;
  for (const placeholder of placeholders) {
    const result = runPlaceholder(placeholder.name, placeholder.run);
    if (!result.success) {
      allSucceeded = false;
    }
  }
  return allSucceeded;
}

const runningServers: Server[] = [];

async function listenOnLoopback(server: Server, port: number): Promise<number> {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  runningServers.push(server);
  return (server.address() as AddressInfo).port;
}

/**
 * Starts the self-contained loopback mocks: the mock-control service and the flows mock (F-012, SIM-MCK-14).
 * The two share one run manager, so the control API resets and sets faults on flows mock runs.
 * Port 0 picks a free port, which tests use.
 */
export async function startLocalMockSuite(
  contractPath = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
  port = 3000,
  flowsPort = Number(process.env.FLOWS_MOCK_PORT ?? 3007),
): Promise<boolean> {
  try {
    loadMockControlContract(contractPath);
  } catch {
    process.stderr.write("local-start: contract-mismatch result=failure\n");
    return false;
  }
  try {
    const flows = createFlowsMock();
    const controlPort = await listenOnLoopback(createMockControlServer({ port, manager: flows.manager }), port);
    process.stderr.write(`local-start: mock-control url=http://127.0.0.1:${controlPort} result=ready\n`);
    const flowsMockPort = await listenOnLoopback(flows.server, flowsPort);
    process.stderr.write(`local-start: flows-mock url=http://127.0.0.1:${flowsMockPort} result=ready\n`);
  } catch (error) {
    process.stderr.write(`local-start: flows-mock result=failure reason=${(error as Error).message}\n`);
    await stopLocalMockSuite();
    return false;
  }
  return true;
}

export interface LocalSimulationOptions {
  /** Where each `local-start:` line goes; defaults to standard error, as F-001's lines do. */
  write?: (line: string) => void;
  outputFolder?: string;
  /** 0 picks a free port; each defaults to its setting (3000, 3001, 3002). */
  ports?: { mockControl?: number; engine?: number; proxy?: number };
  settings?: SimulationSettings;
}

export interface LocalSimulation {
  ok: boolean;
  exitCode: 0 | 1;
  elapsedSeconds: number;
  engineUrl: string;
  /** Absent only when mock control itself did not start. */
  environment?: SimulationEnvironment;
  close: () => Promise<void>;
}

const portOf = (url: string): number => Number(new URL(url).port);
const seedNames = (): string[] => readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json")).map((name) => name.replace(".json", ""));

/** A mock is ready when a run can be made from its seed; the run is ended again at once. */
async function checkMock(environment: SimulationEnvironment, seed: string): Promise<void> {
  const handle = await environment.mockControl().createRun("MOCK-TEST-PERSONA", seed, seed.toUpperCase());
  if (!handle) throw new Error(`No mock run could be made from seed ${seed}.`);
  environment.manager.end(handle.runId);
}

/** The engine is ready when its health says every part is, which includes the government side and the test-only target. */
async function checkEngine(engineUrl: string): Promise<void> {
  const health = await (await fetch(`${engineUrl}/v1/health`)).json() as { ready: boolean };
  if (!health.ready) throw new Error("The scenario engine is not ready.");
}

function writeCredentialFile(folder: string, credential: string): void {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, "simulation-control-token");
  writeFileSync(path, `${credential}\n`, { mode: 0o600 });
  chmodSync(path, 0o600);
}

/**
 * Starts the engine, the proxy, the probe and every mock offline, prints one result line per part and the elapsed
 * seconds, and reports failure if any part failed (FR-030). The control credential goes in a 0600 file and is never printed.
 */
export async function startLocalSimulation(options: LocalSimulationOptions = {}): Promise<LocalSimulation> {
  const write = options.write ?? ((line: string) => { process.stderr.write(`${line}\n`); });
  const settings = options.settings ?? loadSimulationSettings();
  const outputFolder = options.outputFolder ?? settings.outputFolder;
  const credential = `MOCK-TOKEN-${randomUUID()}`;
  const started = Date.now();
  const closers: Array<() => Promise<void>> = [];
  let failed = false;
  let engineUrl = "";

  const part = async <T>(name: string, start: () => Promise<T>): Promise<T | undefined> => {
    try {
      const value = await start();
      write(`local-start: part=${name} result=ready`);
      return value;
    } catch {
      failed = true;
      write(`local-start: part=${name} result=failure`);
      return undefined;
    }
  };

  const environment = await part("mock-control", async () => {
    loadMockControlContract("specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml");
    loadMockControlExtensionContract();
    const created = await startSimulationEnvironment({
      settings, outputFolder, controlCredential: credential, proxy: false, mockControlPort: options.ports?.mockControl ?? portOf(settings.mockControlUrl),
    });
    closers.push(created.close);
    writeCredentialFile(outputFolder, credential);
    return created;
  });

  const dependentParts = ["direct-call-proxy", "scenario-engine", "ring-fence-probe", ...seedNames().map((seed) => `mock-${seed.toUpperCase()}`)];
  if (!environment) {
    for (const name of dependentParts) await part(name, async () => { throw new Error("Mock control did not start."); });
  } else {
    await Promise.all([
      part("direct-call-proxy", async () => {
        const proxy = await startProxy({ settings, controlCredential: credential, port: options.ports?.proxy ?? settings.proxyPort });
        closers.push(proxy.close);
        // The engine reads the proxy's address when a step needs it, so setting it here is early enough.
        Object.assign(environment, { proxyUrl: proxy.url, proxyLog: () => proxy.log });
      }),
      part("scenario-engine", async () => {
        const server = await startEngineServer({ environment, port: options.ports?.engine ?? settings.scenarioEnginePort });
        closers.push(() => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }));
        engineUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
        await checkEngine(engineUrl);
      }),
      part("ring-fence-probe", async () => probeReady()),
      ...seedNames().map((seed) => part(`mock-${seed.toUpperCase()}`, () => checkMock(environment, seed))),
    ]);
  }

  const elapsedSeconds = (Date.now() - started) / 1000;
  // Reported, never a failure on its own: the five-minute target binds at F-048 (PD-01 option B).
  write(`local-start: elapsed-seconds=${elapsedSeconds.toFixed(1)}`);
  return {
    ok: !failed, exitCode: failed ? 1 : 0, elapsedSeconds, engineUrl, environment,
    close: async () => { for (const close of closers.splice(0).reverse()) await close().catch(() => undefined); },
  };
}

/** Closes every mock the last start opened. Tests call it; the start command runs until it is stopped. */
export async function stopLocalMockSuite(): Promise<void> {
  for (const server of runningServers.splice(0)) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

/**
 * Smoke start for NFR-001: the mock-control service on a free loopback port, one isolated run for each seed,
 * every run ready, then stop. It reaches no host outside this machine.
 */
export async function runSmokeStart(
  contractPath = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
  seedFolder = "data/synthetic/seeds",
  packPath = "data/synthetic/generated/pack.json",
): Promise<{ seeds: number; elapsedMs: number; success: boolean; problems: string[] }> {
  const started = performance.now();
  const problems: string[] = [];
  startLocalPlaceholders([]);
  const manager = new MockRunManager();
  const server = createMockControlServer({ port: 0, manager });
  let seeds = 0;
  try {
    loadMockControlContract(contractPath);
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const packVersion = (JSON.parse(readFileSync(packPath, "utf8")) as { packVersion: string }).packVersion;
    for (const fileName of readdirSync(seedFolder).filter((name) => name.endsWith(".json")).sort()) {
      const seedName = fileName.replace(/\.json$/, "");
      const seedVersion = (JSON.parse(readFileSync(`${seedFolder}/${fileName}`, "utf8")) as { packVersion?: string }).packVersion;
      if (seedVersion !== packVersion) {
        problems.push(`seed ${seedName} has packVersion ${seedVersion} but the pack is ${packVersion}`);
        continue;
      }
      // Each run is isolated in memory; a seed that cannot be loaded or is not ready is a failure.
      if (manager.create("MOCK-TEST-PERSONA", seedName).state === "ready") seeds += 1;
      else problems.push(`seed ${seedName} is not ready`);
    }
  } catch (error) {
    problems.push(error instanceof Error ? error.message : "unexpected error");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  return { seeds, elapsedMs: Math.round(performance.now() - started), success: problems.length === 0 && seeds > 0, problems };
}

/** The plain start: the whole simulation (F-043), then the flows mock (F-012) on its own port beside it. */
async function main(): Promise<void> {
  if (process.argv.includes("--smoke")) {
    const result = await runSmokeStart();
    for (const problem of result.problems) process.stderr.write(`local-start: ${problem}\n`);
    process.stdout.write(`local-start: smoke seeds=${result.seeds} elapsedMs=${result.elapsedMs} result=${result.success ? "success" : "failure"}\n`);
    process.exit(result.success ? 0 : 1);
  }
  const simulation = await startLocalSimulation();
  let flowsReady = false;
  try {
    const flows = createFlowsMock();
    const port = await listenOnLoopback(flows.server, Number(process.env.FLOWS_MOCK_PORT ?? 3007));
    process.stderr.write(`local-start: flows-mock url=http://127.0.0.1:${port} result=ready\n`);
    flowsReady = true;
  } catch (error) {
    process.stderr.write(`local-start: flows-mock result=failure reason=${(error as Error).message}\n`);
  }
  if (!simulation.ok || !flowsReady) process.exit(1);
}

if (process.argv[1]?.endsWith("start-local.ts")) {
  void main();
}
