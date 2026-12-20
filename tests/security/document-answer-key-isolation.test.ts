// F-024 T016 (TS-32, T-KEY; FR-028, NFR-SEC-D07, SYN-KEY-04): the document answer key is test material only. No module under
// services, apps, mocks, connectors or packages names it or loads it, and no seed a mock loads holds a value only the key has.
// The scan is proved first on a planted import, so it can fail.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const KEY_PATH = "data/synthetic/answer-key/document-answer-key.json";
const SEEDS_FOLDER = "data/synthetic/seeds";
/** A line that imports, requires, reads or names the key by its file name. */
const NAMES_THE_KEY = /document-answer-key/;
/** Words only the key holds: a seed or a screen that carried one would be loading the key's work. */
const KEY_ONLY_VALUES = /document-answer-key|"settingsConfigurations"|"unmappedParentKinds"|"expectedConnectorResults"/;

const namesTheKey = (source: string) => NAMES_THE_KEY.test(source);

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("F-024 the document answer key is never loaded by the hub or a mock (FR-028)", () => {
  it("the scan can fail: it finds an import of the key in a planted source", () => {
    expect(namesTheKey(`import key from "../../data/synthetic/answer-key/document-answer-key.json";`)).toBe(true);
    expect(namesTheKey(`const text = readFileSync("data/synthetic/answer-key/document-answer-key.json", "utf8");`)).toBe(true);
    expect(namesTheKey(`import { settings } from "./document-settings";`)).toBe(false);
  });

  it("the committed key exists, so the scans below guard a real file", () => {
    expect(existsSync(KEY_PATH)).toBe(true);
  });

  it.each(["services", "apps", "mocks", "connectors", "packages"])("fr_028 no module under %s names the document answer key", (directory) => {
    const files = sourceFiles(directory);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(namesTheKey(readFileSync(file, "utf8")), file).toBe(false);
  });

  it("syn_key_04 no seed a mock loads holds a key-only key or value", () => {
    const seeds = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBeGreaterThan(0);
    for (const name of seeds) expect(readFileSync(join(SEEDS_FOLDER, name), "utf8"), name).not.toMatch(KEY_ONLY_VALUES);
  });
});
