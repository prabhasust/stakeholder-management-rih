// F-025 T022 (FR-026, NFR-SEC-D07, SYN-KEY-04): the relationship answer key is test material only. No module under
// services, apps, mocks, connectors or packages names it, and no seed a mock loads holds a value only the key has.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const KEY_PATH = "data/synthetic/answer-key/relationship-answer-key.json";
const SEEDS_FOLDER = "data/synthetic/seeds";
const KEY_ONLY_VALUES = /relationship-answer-key|"weightConfigurations"|"thresholdConfigurations"|"canaryVisible"|"surfacesEmpty"/;

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("F-025 the relationship answer key is never loaded by the hub or a mock (FR-026)", () => {
  it("fr_026 the committed key exists, so the scans below guard a real file", () => {
    expect(existsSync(KEY_PATH)).toBe(true);
  });

  it.each(["services", "apps", "mocks", "connectors", "packages"])("fr_026 no module under %s names the relationship answer key", (directory) => {
    const files = sourceFiles(directory);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/relationship-answer-key/);
  });

  it("syn_key_04 no seed a mock loads holds a key-only key or value", () => {
    const seeds = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBeGreaterThan(0);
    for (const name of seeds) expect(readFileSync(join(SEEDS_FOLDER, name), "utf8"), name).not.toMatch(KEY_ONLY_VALUES);
  });
});
