// Tenant-free local start for FR-012 and SC-003.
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

if (process.argv[1]?.endsWith("start-local.ts")) {
  void startLocalMockSuite().then((succeeded) => {
    if (!succeeded) process.exit(1);
  });
}
