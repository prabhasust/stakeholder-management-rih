// T016 T-KEY-03 (FR-030, US5-s5, SYN-KEY-04, SIM-DAT-07; SC-008): the answer key is for tests only. Under a file-read
// trace, a full start of the system and a question asked through the backend open nothing in
// data/synthetic/answer-key/. Static: no source of the assistant mock, CON-11 or the backend's assistant module names
// the folder. Same method as F-007's T-KEY-02 (documents-answer-key-isolation.test.ts). Synthetic data only.
import fs, { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askHub } from "../helpers/assistant-ask";
import { assistantSeedQuestions, U2 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const ANSWER_KEY_FOLDER = "answer-key";
const START_TIME_LIMIT = 300_000;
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

describe("T-KEY-03 a full start and a question through the backend open nothing in the answer key", () => {
  it("traces the assistant seed read (so the trace is not empty) and never a read of the answer key", async () => {
    // The question is taken from the seed before the trace starts; the test reads no key at all.
    const question = assistantSeedQuestions().find((candidate) => candidate.questionKind === "known")?.question as string;
    traceReads();
    let system: StartedSystem | undefined;
    try {
      system = await startSystem({ write: () => undefined });
      const reply = await askHub(system, { token: await system.tokenFor(U2), body: { question } });
      expect(reply.status).toBe(200);
    } finally {
      await system?.stop();
    }
    expect(opened.some((path) => path.endsWith("sys-009.json"))).toBe(true);
    expect(opened.filter((path) => path.includes(ANSWER_KEY_FOLDER))).toEqual([]);
  }, START_TIME_LIMIT);

  it("sees a read of the answer key when one is made, so the trace can fail", () => {
    traceReads();
    readFileSync("data/synthetic/answer-key/assistant-answer-key.json", "utf8");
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

describe("T-KEY-03 no assistant source names the answer key", () => {
  it.each(["mocks/assistant", "connectors/assistant", "services/bff/src/assistant"])("%s does not name it", (directory) => {
    for (const file of sourceFiles(directory)) expect(readFileSync(file, "utf8"), file).not.toContain(ANSWER_KEY_FOLDER);
  });
});
