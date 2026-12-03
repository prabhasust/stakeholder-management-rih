// T-KEY-02: neither the documents mock nor the hub code of F-007 opens the answer key (FR-030, US5-s5, SYN-KEY-04).
// Dynamic: file reads are traced while every local mock starts and the documents mock answers calls. Static: no source
// of the documents mock, the connector or the documents gateway names the answer-key folder.
import fs, { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startDocumentsMock } from "../helpers/documents-mock-harness";

const ANSWER_KEY_FOLDER = "answer-key";
let opened: string[] = [];

// Wraps the fs functions that open a file and records the path each is given. The wrappers still read the file.
function traceReads(): void {
  const record = (path: unknown): void => { opened.push(String(path)); };
  for (const name of ["readFileSync", "openSync", "createReadStream"] as const) {
    const original = fs[name] as (...args: unknown[]) => unknown;
    vi.spyOn(fs, name as "readFileSync").mockImplementation(((...args: unknown[]) => { record(args[0]); return original(...args); }) as never);
  }
  const originalReadFile = fs.promises.readFile.bind(fs.promises);
  vi.spyOn(fs.promises, "readFile").mockImplementation(((...args: Parameters<typeof originalReadFile>) => { record(args[0]); return originalReadFile(...args); }) as never);
  // Modules that import { readFileSync } by name see the wrapper only after this call.
  syncBuiltinESMExports();
}

beforeEach(() => { opened = []; });
afterEach(() => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

describe("T-KEY-02 the answer key is not opened while the documents mock runs", () => {
  it("traces the seed read (so the trace is not empty) and never a read of the answer key", async () => {
    traceReads();
    const running = await startDocumentsMock();
    try {
      const run = running.mock.createRun("SEED-USER-004");
      const drives = await running.send(run.tokens["SEED-USER-004"], "delegated", "GET", "/v1.0/sites/site-srih-hub/drives");
      expect(drives.status).toBe(200);
      await running.send(run.tokens["SEED-USER-001"], "delegated", "GET", "/v1.0/drives/drive-network/items/root/children");
      running.mock.resetRun(run.runId);
    } finally {
      await running.close();
    }
    expect(opened.some((path) => path.endsWith("sys-004.json"))).toBe(true);
    expect(opened.filter((path) => path.includes(ANSWER_KEY_FOLDER))).toEqual([]);
  });

  it("sees a read of the answer key when one is made, so the trace can fail", () => {
    traceReads();
    readFileSync("data/synthetic/answer-key/answer-key.json", "utf8");
    expect(opened.filter((path) => path.includes(ANSWER_KEY_FOLDER))).toHaveLength(1);
  });
});

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|json)$/.test(name) ? [path] : [];
  });
}

describe("T-KEY-02 no documents source names the answer key", () => {
  it.each(["mocks/document-store", "connectors/document-store", "services/bff/src/documents"])("%s does not name it", (directory) => {
    for (const file of sourceFiles(directory)) expect(readFileSync(file, "utf8"), file).not.toContain(ANSWER_KEY_FOLDER);
  });
});
