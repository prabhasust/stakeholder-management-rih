// Tenant-free local start for FR-012 and SC-003.
import { readFileSync, readdirSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createFlowsMock } from "../mocks/flows/server";
import { createRecordStoreMock } from "../mocks/record-store/server";
import { loadMockControlContract } from "../mocks/shared/contract-loader";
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
// Servers that close themselves (the records mock is HTTPS and has its own close).
const runningClosers: Array<() => Promise<void>> = [];

export interface StartedRecordStore {
  url: string;
  packVersion: string;
  seedItemCount: number;
}
let startedRecordStore: StartedRecordStore | undefined;

async function listenOnLoopback(server: Server, port: number): Promise<number> {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  runningServers.push(server);
  return (server.address() as AddressInfo).port;
}

/**
 * Starts the self-contained loopback mocks: the mock-control service, the flows mock (F-012) and the records
 * mock (F-005, SIM-MCK-14). They share one run manager, so the control API resets and sets faults on the runs
 * of each. Port 0 picks a free port, which tests use; the records mock then takes a free port too.
 */
export async function startLocalMockSuite(
  contractPath = "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
  port = 3000,
  flowsPort = Number(process.env.FLOWS_MOCK_PORT ?? 3007),
  recordsPort = port === 0 ? 0 : Number(process.env.RECORDS_MOCK_PORT ?? 3443),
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
    await startRecordsMock(flows.manager, recordsPort);
  } catch (error) {
    process.stderr.write(`local-start: mock result=failure reason=${(error as Error).message}\n`);
    await stopLocalMockSuite();
    return false;
  }
  return true;
}

// The records mock refuses to start from a seed of another pack version (SYN-SEED-04): making one run
// loads the seed and checks it, so a bad seed stops the whole start.
async function startRecordsMock(manager: MockRunManager, port: number): Promise<void> {
  const mock = createRecordStoreMock({ manager });
  const run = mock.createRun("SEED-USER-004");
  const listening = await mock.listen(port);
  runningClosers.push(listening.close);
  const seed = mock.seedSummary(run.runId);
  startedRecordStore = { url: listening.url, packVersion: seed?.packVersion ?? "", seedItemCount: seed?.itemCount ?? 0 };
  process.stderr.write(`local-start: record-store url=${listening.url} packVersion=${startedRecordStore.packVersion} result=ready\n`);
}

/** Closes every mock the last start opened. Tests call it; the start command runs until it is stopped. */
export async function stopLocalMockSuite(): Promise<void> {
  startedRecordStore = undefined;
  for (const server of runningServers.splice(0)) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  for (const close of runningClosers.splice(0)) await close();
}

export interface LocalSuite {
  ready: boolean;
  /** The mocks that came up, by name. */
  mocks: string[];
  recordStore?: StartedRecordStore;
  close(): Promise<void>;
}

/** The one command's start (FR-033, SIM-MCK-14): every mock on a free loopback port, and what the records mock started from. */
export async function startLocalSuite(): Promise<LocalSuite> {
  const ready = await startLocalMockSuite(undefined, 0, 0, 0);
  return {
    ready,
    mocks: ready ? ["mock-control", "flows", "record-store"] : [],
    recordStore: startedRecordStore,
    close: stopLocalMockSuite,
  };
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

async function main(): Promise<void> {
  if (!process.argv.includes("--smoke")) {
    if (!(await startLocalMockSuite())) process.exit(1);
    return;
  }
  const result = await runSmokeStart();
  for (const problem of result.problems) process.stderr.write(`local-start: ${problem}\n`);
  process.stdout.write(`local-start: smoke seeds=${result.seeds} elapsedMs=${result.elapsedMs} result=${result.success ? "success" : "failure"}\n`);
  process.exit(result.success ? 0 : 1);
}

if (process.argv[1]?.endsWith("start-local.ts")) {
  void main();
}
