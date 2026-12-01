// Tenant-free local start for FR-012 and SC-003.
import { chmodSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { startProxy } from "../mocks/direct-call-proxy/proxy-server";
import { probeReady } from "../mocks/ring-fence-probe/probe";
import { loadSimulationSettings, type SimulationSettings } from "../mocks/scenario-engine/environment-guard";
import { startEngineServer } from "../mocks/scenario-engine/engine-server";
import { startSimulationEnvironment, type SimulationEnvironment } from "../mocks/scenario-engine/local-environment";
import { loadMockControlContract, loadMockControlExtensionContract } from "../mocks/shared/contract-loader";
import { createMockControlServer } from "../mocks/shared/mock-control-server";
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

/** Starts the self-contained loopback mock-control service. */
export async function startLocalMockSuite(
  contractPath = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
  port = 3000,
): Promise<boolean> {
  try {
    loadMockControlContract(contractPath);
  } catch {
    process.stderr.write("local-start: contract-mismatch result=failure\n");
    return false;
  }
  const server = createMockControlServer({ port });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  process.stderr.write(`local-start: mock-control url=http://127.0.0.1:${port} result=ready\n`);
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

if (process.argv[1]?.endsWith("start-local.ts")) {
  void startLocalSimulation().then((simulation) => {
    if (!simulation.ok) process.exit(simulation.exitCode);
  });
}
