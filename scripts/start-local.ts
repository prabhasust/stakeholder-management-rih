// Tenant-free local start for FR-012 and SC-003.
import { readFileSync, readdirSync } from "node:fs";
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
