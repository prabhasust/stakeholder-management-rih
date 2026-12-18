// F-020 T012 (TS T-KEY-02; FR-034, SYN-KEY-06, SYN-KEY-04, SIM-DAT-07): the AI capture answer key and the sandbox prompts
// are for tests, the scoring run and a person only. No product or mock module names them, and a full start of the
// system opens neither file. Same method as F-019's T-KEY-03 (assistant-answer-key-isolation.test.ts). Written before the
// key exists: the key file is required to be there, so it fails until T016.
import fs, { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { AI_KEY_PATH, AI_PROMPTS_PATH } from "../support/ai-capture-pack";

const START_TIME_LIMIT = 300_000;
const PRODUCT_FOLDERS = ["services", "mocks", "connectors", "apps", "packages"];
/** What a module would have to name to read the key or the prompts, or to build them. */
const KEY_REFERENCE = /ai-capture-answer-key|ai-capture-prompts|createAiCaptureAnswerKey|ai-capture-cases/;
let opened: string[] = [];

function sourceFilesIn(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return name === "node_modules" || name === "dist" ? [] : sourceFilesIn(path);
    return /\.(ts|tsx|js|mjs|cjs|json|yaml|yml)$/.test(name) ? [path] : [];
  });
}

const filesNamingTheKey = (files: readonly string[], textOf: (file: string) => string): string[] => files.filter((file) => KEY_REFERENCE.test(textOf(file)));

function traceReads(): void {
  const record = (path: unknown): void => { opened.push(String(path)); };
  for (const name of ["readFileSync", "openSync", "createReadStream"] as const) {
    const original = fs[name] as (...args: unknown[]) => unknown;
    vi.spyOn(fs, name as "readFileSync").mockImplementation(((...args: unknown[]) => { record(args[0]); return original(...args); }) as never);
  }
  const originalReadFile = fs.promises.readFile.bind(fs.promises);
  vi.spyOn(fs.promises, "readFile").mockImplementation(((...args: Parameters<typeof originalReadFile>) => { record(args[0]); return originalReadFile(...args); }) as never);
  syncBuiltinESMExports();
}

beforeEach(() => { opened = []; });
afterEach(() => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

describe("T-KEY-02 no product or mock module names the AI capture key (dependency rule)", () => {
  it("the key and the prompts exist, so the rule has something to protect", () => {
    expect(existsSync(AI_KEY_PATH), AI_KEY_PATH).toBe(true);
    expect(existsSync(AI_PROMPTS_PATH), AI_PROMPTS_PATH).toBe(true);
  });

  it.each(PRODUCT_FOLDERS)("%s names neither file nor the module that builds them", (folder) => {
    const files = sourceFilesIn(folder);
    expect(files.length, `${folder} holds no source file to scan`).toBeGreaterThan(0);
    expect(filesNamingTheKey(files, (file) => readFileSync(file, "utf8"))).toEqual([]);
  });

  it("would name a file that reads the key, so the scan can fail", () => {
    const planted = new Map([
      ["services/bff/src/planted-a.ts", "readFileSync('data/synthetic/answer-key/ai-capture-answer-key.json');"],
      ["mocks/assistant/planted-b.ts", "import { createAiCaptureAnswerKey } from '../../data/synthetic/capture-answer-key';"],
      ["apps/web/src/planted-c.ts", "export const harmless = 1;"],
    ]);
    expect(filesNamingTheKey([...planted.keys()], (file) => planted.get(file) as string)).toEqual(["services/bff/src/planted-a.ts", "mocks/assistant/planted-b.ts"]);
  });
});

describe("T-KEY-02 a full start of the system opens neither file", () => {
  it("traces the assistant seed read (so the trace is not empty) and never a read of the key or the prompts", async () => {
    traceReads();
    let system: StartedSystem | undefined;
    try {
      system = await startSystem({ write: () => undefined });
    } finally {
      await system?.stop();
    }
    expect(opened.some((path) => path.endsWith("sys-009.json")), "the trace saw the assistant seed").toBe(true);
    expect(opened.filter((path) => /ai-capture-answer-key|ai-capture-prompts/.test(path))).toEqual([]);
  }, START_TIME_LIMIT);

  it("sees a read of the key when one is made, so the trace can fail", () => {
    traceReads();
    if (existsSync(AI_KEY_PATH)) readFileSync(AI_KEY_PATH, "utf8");
    else readFileSync("data/synthetic/answer-key/answer-key.json", "utf8");
    expect(opened.filter((path) => path.includes("answer-key"))).toHaveLength(1);
  });
});
