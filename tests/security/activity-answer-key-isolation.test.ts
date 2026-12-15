// F-035 T020 (TS-29; FR-030, NFR-SEC-D07, SYN-KEY-04): the activity answer key is test material only. No module under
// services, apps, mocks, connectors or packages imports, loads or names it, and no seed a mock loads holds a key or value only the key has.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const KEY_PATH = "data/synthetic/answer-key/activity-answer-key.json";
const SEEDS_FOLDER = "data/synthetic/seeds";
/** Names that only the key (or its generator) holds: the file, its builder, and the parts of its entries. */
const KEY_ONLY_VALUES = /activity-answer-key|createActivityAnswerKey|"neverSeen"|"notedViews"|"recordActivity"|"connectorTest"|"notInMocks"/;

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx|js|mjs|json)$/.test(name) ? [path] : [];
  });
}

describe("F-035 the activity answer key is never loaded by the hub or a mock (FR-030)", () => {
  it("fr_030 the committed key exists, so the scans below guard a real file", () => {
    expect(existsSync(KEY_PATH)).toBe(true);
  });

  it.each(["services", "apps", "mocks", "connectors", "packages"])("fr_030 no module under %s imports, loads or names the activity answer key", (directory) => {
    const files = sourceFiles(directory);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/activity-answer-key|createActivityAnswerKey/);
  });

  it("syn_key_04 no seed a mock loads holds a key-only name or value", () => {
    const seeds = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBeGreaterThan(0);
    for (const name of seeds) expect(readFileSync(join(SEEDS_FOLDER, name), "utf8"), name).not.toMatch(KEY_ONLY_VALUES);
  });

  it("syn_key_04 the activity layout and key are read only by the generator and by tests", () => {
    const importers = ["data/synthetic", "tests"].flatMap(sourceFiles).filter((file) => /\.ts$/.test(file) && /activity-answer-key/.test(readFileSync(file, "utf8")));
    for (const file of importers) expect(file.startsWith("data/synthetic/") || file.startsWith("tests/"), file).toBe(true);
  });
});
