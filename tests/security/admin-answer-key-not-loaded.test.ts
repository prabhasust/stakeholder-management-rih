// T014 (T-ADKEY-03; FR-034, NFR-SEC-D07, SYN-KEY-04): the administration answer key is test material only. No module of
// the hub or a mock names it, no seed a mock loads holds a value only the key holds, and the records mock does not open
// it while it runs. It extends the scan of answer-key-not-loaded.test.ts to the new key.
import fs, { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { API, startRecordsMock } from "../support/records-mock-client";

const KEY_FILE = "data/synthetic/answer-key/admin-answer-key.json";
const SEEDS_FOLDER = "data/synthetic/seeds";
// Names and values only the key holds: a seed that held one would hand a mock the expected answers.
const ADMIN_KEY_ONLY_VALUES = /admin-answer-key|"retiredRoleFilter"|"scriptedChanges"|"accessReportPeriods"|"expectedRefusal"|"pickLists"|"retiredCarriers"|"usageWeeks"/;

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("T-ADKEY-03 the administration answer key is never loaded by the hub or a mock", () => {
  it("nfr_sec_d07 the committed key exists, so the scans below guard a real file", () => {
    expect(existsSync(KEY_FILE)).toBe(true);
  });

  it.each(["services", "apps", "mocks", "connectors", "packages"])("nfr_sec_d07 no module under %s names admin-answer-key", (directory) => {
    for (const file of sourceFiles(directory)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/admin-answer-key/);
    }
  });

  it("nfr_sec_d07 no seed a mock loads holds a value only the key holds", () => {
    const seedFiles = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(seedFiles.length).toBeGreaterThan(0);
    for (const name of seedFiles) {
      expect(readFileSync(join(SEEDS_FOLDER, name), "utf8"), name).not.toMatch(ADMIN_KEY_ONLY_VALUES);
    }
  });
});

describe("T-ADKEY-03 the records mock does not open the key while it runs", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    syncBuiltinESMExports();
  });

  it("traces reads that include the seed (so the trace is not empty) and never the key", async () => {
    const opened: string[] = [];
    for (const name of ["readFileSync", "openSync", "createReadStream"] as const) {
      const original = fs[name] as (...args: unknown[]) => unknown;
      vi.spyOn(fs, name as "readFileSync").mockImplementation(((...args: unknown[]) => { opened.push(String(args[0])); return original(...args); }) as never);
    }
    syncBuiltinESMExports();
    const running = await startRecordsMock();
    try {
      await running.call("SEED-USER-004", "GET", `${API}/srih_interactions?$select=srih_subject`);
      await running.call("SEED-USER-001", "GET", `${API}/srih_interactiontypes?$select=srih_code`);
      running.mock.resetRun(running.run.runId);
    } finally {
      await running.close();
    }
    expect(opened.some((path) => path.endsWith("sys-006.json"))).toBe(true);
    expect(opened.filter((path) => path.includes("admin-answer-key"))).toEqual([]);
  });

  it("sees a read of the key when one is made, so the trace can fail", () => {
    const opened: string[] = [];
    const original = fs.readFileSync as (...args: unknown[]) => unknown;
    vi.spyOn(fs, "readFileSync").mockImplementation(((...args: unknown[]) => { opened.push(String(args[0])); return original(...args); }) as never);
    syncBuiltinESMExports();
    // The key may not exist yet while the generator is being built; the trace sees the attempt either way.
    try { fs.readFileSync(KEY_FILE, "utf8"); } catch { /* the read was still traced */ }
    expect(opened.filter((path) => path.includes("admin-answer-key"))).toHaveLength(1);
  });
});
