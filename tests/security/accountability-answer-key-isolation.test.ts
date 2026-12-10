// F-026 T005 (FR-019, NFR-SEC-D07, SYN-KEY-04): the accountability answer key is test material only. No module under
// services, apps, mocks, connectors or packages names or loads it, and no seed a mock loads holds a key-only value.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const KEY_PATH = "data/synthetic/answer-key/accountability-answer-key.json";
const SEEDS_FOLDER = "data/synthetic/seeds";
// Words only the key holds: its marker, its view ids and its refusal ids.
const KEY_ONLY_VALUES = /accountability-answer-key|ACV-VIEW-|ACV-REF-|F-026 accountability answer key/;

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("F-026 the accountability answer key is never loaded by the hub or a mock (FR-019)", () => {
  it("fr_019 the committed key exists, so the scans below guard a real file", () => {
    expect(existsSync(KEY_PATH)).toBe(true);
  });

  it.each(["services", "apps", "mocks", "connectors", "packages"])("fr_019 no module under %s names the accountability answer key", (directory) => {
    const files = sourceFiles(directory);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/accountability-answer-key/);
  });

  it("syn_key_04 no seed a mock loads holds a key-only value", () => {
    const seeds = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBeGreaterThan(0);
    for (const name of seeds) expect(readFileSync(join(SEEDS_FOLDER, name), "utf8"), name).not.toMatch(KEY_ONLY_VALUES);
  });
});
