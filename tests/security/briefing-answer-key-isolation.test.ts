// F-030 T009 (T-AKEY-01; FR-027, SYN-KEY-01, SYN-KEY-04, NFR-SEC-D07): the briefing answer key is test material only. No
// module under services, apps, mocks, connectors or packages imports, loads or names it, and no seed a mock loads holds a
// key or value only the key has. Every check counts its files and fails on zero.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRIEFING_KEY_PATH, SEEDS_FOLDER } from "../support/briefing-pack";

/** Names that only the key (or its generator) holds: the file, its builder, and the parts of its entries. */
const KEY_ONLY_VALUES = /briefing-answer-key|createBriefingAnswerKey|"aiLogIdsAbsent"|"fromRecordsByCause"|"accessLogIds"|"interimNotices"|"relationshipHistory"|"assistantLines"/;

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx|js|mjs|json)$/.test(name) ? [path] : [];
  });
}

describe("F-030 the briefing answer key is never loaded by the hub or a mock (FR-027)", () => {
  it("syn_key_04 the committed key exists, so the scans below guard a real file", () => {
    expect(existsSync(BRIEFING_KEY_PATH)).toBe(true);
  });

  it.each(["services", "apps", "mocks", "connectors", "packages"])("syn_key_04 no module under %s imports, loads or names the briefing answer key", (directory) => {
    const files = sourceFiles(directory);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/briefing-answer-key|createBriefingAnswerKey/);
  });

  it("syn_key_04 no seed a mock loads holds a key-only name or value", () => {
    const seeds = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBeGreaterThan(0);
    for (const name of seeds) expect(readFileSync(join(SEEDS_FOLDER, name), "utf8"), name).not.toMatch(KEY_ONLY_VALUES);
  });

  it("syn_key_04 the briefing layout and key are read only by the generator and by tests", () => {
    const importers = ["data/synthetic", "tests"].flatMap(sourceFiles).filter((file) => /\.ts$/.test(file) && /briefing-answer-key/.test(readFileSync(file, "utf8")));
    expect(importers.length).toBeGreaterThan(0);
    for (const file of importers) expect(file.startsWith("data/synthetic/") || file.startsWith("tests/"), file).toBe(true);
  });

  it("syn_key_04 the key holds the parts only a key holds, so the seed scan looks for something real", () => {
    expect(existsSync(BRIEFING_KEY_PATH)).toBe(true);
    const text = readFileSync(BRIEFING_KEY_PATH, "utf8");
    for (const part of ['"aiLogIdsAbsent"', '"fromRecordsByCause"', '"accessLogIds"', '"relationshipHistory"']) expect(text, part).toContain(part);
  });
});
