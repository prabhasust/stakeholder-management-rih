// T-KEY-03 (F-039 FR-032, SYN-KEY-04, NFR-SEC-D07): the F-039 answer key is test material only. No module under apps,
// services, connectors, packages or mocks names it, and no seed a mock loads holds a value only the key has.
// `product-code-never-imports-mocks` (dependency-cruiser) covers the import graph; this test covers the names.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SEEDS_FOLDER = "data/synthetic/seeds";
const KEY_MODULE = /f039-answer-key/;
// Words that only the key holds (data-model section 9). A seed holding one has leaked the answers into the mock.
const KEY_ONLY_VALUES = /"asCatalogued"|"withTestOnlyCatalogueView"|"hubCurrentTitle"|"faultTests"/;
const PRODUCT_FOLDERS = ["apps", "services", "connectors", "packages", "mocks"];

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

/** The product files that name the key module. Takes the text reader as an argument so the mutation below needs no file. */
function filesNamingTheKey(files: readonly string[], read: (path: string) => string): string[] {
  return files.filter((file) => KEY_MODULE.test(read(file)));
}

describe("F-039 the answer key is never loaded by the hub or a mock (FR-032)", () => {
  it.each(PRODUCT_FOLDERS)("no module under %s names the F-039 answer key", (directory) => {
    const files = sourceFiles(directory);
    expect(files.length).toBeGreaterThan(0);
    expect(filesNamingTheKey(files, (file) => readFileSync(file, "utf8"))).toEqual([]);
  });

  it("no seed a mock loads holds a key-only field", () => {
    const seeds = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBeGreaterThan(0);
    for (const name of seeds) expect(readFileSync(join(SEEDS_FOLDER, name), "utf8"), name).not.toMatch(KEY_ONLY_VALUES);
  });

  it("mutation: a product file that imports the key is reported", () => {
    const files = [...sourceFiles("services").slice(0, 3), "services/bff/src/added-by-the-mutation.ts"];
    const read = (path: string) => (path.endsWith("added-by-the-mutation.ts")
      ? 'import { f039AnswerKey } from "../../../data/synthetic/f039-answer-key";'
      : readFileSync(path, "utf8"));
    expect(filesNamingTheKey(files, read)).toEqual(["services/bff/src/added-by-the-mutation.ts"]);
  });
});
