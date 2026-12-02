// The answer key is never opened by the records mock or the hub (T-KEY-02; FR-040, SYN-KEY-04).
// Dynamic: file reads are traced while the mock starts and answers calls. Static: no product or mock source names the file.
import fs, { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API, startRecordsMock } from "../support/records-mock-client";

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

describe("T-KEY-02 the answer key is not opened while the records mock runs", () => {
  it("traces reads that include the seed (so the trace is not empty) and never the answer key", async () => {
    traceReads();
    const running = await startRecordsMock();
    try {
      await running.call("SEED-USER-004", "GET", `${API}/srih_interactions?$select=srih_subject`);
      await running.call("SEED-USER-001", "GET", `${API}/srih_roles?$select=srih_name`);
      running.mock.resetRun(running.run.runId);
    } finally {
      await running.close();
    }

    // Positive control: the mock did read its seed, so a read of the key would have been seen too.
    expect(opened.some((path) => path.endsWith("sys-006.json"))).toBe(true);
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
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("T-KEY-02 no product or mock source names the answer key", () => {
  it.each(["apps", "services", "connectors", "packages", "mocks"])("%s names no answer-key path", (directory) => {
    for (const file of sourceFiles(directory)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/answer-key/);
    }
  });
});
