// Tenant-free local start for FR-012 and SC-003.
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createFlowsMock } from "../mocks/flows/server";
import { loadMockControlContract } from "../mocks/shared/contract-loader";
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

/** Closes every mock the last start opened. Tests call it; the start command runs until it is stopped. */
export async function stopLocalMockSuite(): Promise<void> {
  for (const server of runningServers.splice(0)) {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

if (process.argv[1]?.endsWith("start-local.ts")) {
  void startLocalMockSuite().then((succeeded) => {
    if (!succeeded) process.exit(1);
  });
}
