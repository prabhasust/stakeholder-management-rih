// T004 (FR-011, BI-17; DEC-F006-18, R-16): the access model stays pure and the records mock keeps its own copy.
// packages/access-model/ may not reach the network or the outer layers, and no file under mocks/ may import it.
// The dependency-cruiser rule `access-model-imports-only-canonical-model` is a person's change to a human-owned file
// (pipeline/proposed/F-006-layering-rule.md); until it is installed, this text scan enforces the same boundary.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { describe, expect, it } from "vitest";

const ACCESS_MODEL_FOLDER = "packages/access-model";

/** Outer layers the pure package must never import (DEC-F006-18). */
const FORBIDDEN_FOLDERS = ["connectors/", "mocks/", "services/", "apps/"];
/** Modules that reach the network (BE-22: the rules are pure). */
const FORBIDDEN_MODULES = ["node:http", "node:https", "node:net", "node:tls", "undici", "http", "https", "net", "tls"];

/** Every module name a source file imports: static imports, re-exports, dynamic imports and require calls. */
function importedModules(source: string): string[] {
  const patterns = [/\bfrom\s+["']([^"']+)["']/g, /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g, /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g, /^\s*import\s+["']([^"']+)["']/gm];
  return patterns.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[1]));
}

/** The repository path a relative import lands on; a bare module name is returned unchanged. */
function landsOn(importingFile: string, moduleName: string): string {
  return moduleName.startsWith(".") ? normalize(join(dirname(importingFile), moduleName)) : moduleName;
}

/** What a file under packages/access-model/ does that the boundary forbids; empty when it keeps to it. */
function boundaryBreaksInAccessModel(file: string, source: string): string[] {
  const breaks: string[] = [];
  for (const moduleName of importedModules(source)) {
    const target = landsOn(file, moduleName);
    if (FORBIDDEN_FOLDERS.some((folder) => target.startsWith(folder))) breaks.push(`imports ${moduleName}`);
    if (FORBIDDEN_MODULES.includes(moduleName)) breaks.push(`imports ${moduleName}`);
  }
  // The global fetch reaches the network with no import at all; `something.fetch(` is a method and is allowed.
  if (/(?<![\w.])fetch\s*\(|globalThis\.fetch\s*\(/.test(source)) breaks.push("calls fetch");
  return breaks;
}

/** True when a file under mocks/ imports the access model (R-16: the mock keeps its own copy of the rules). */
function mockImportsAccessModel(file: string, source: string): boolean {
  return importedModules(source).some((moduleName) => landsOn(file, moduleName).startsWith(ACCESS_MODEL_FOLDER));
}

function typeScriptFilesUnder(folder: string, found: string[] = []): string[] {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) typeScriptFilesUnder(path, found);
    else if (/\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

function isTestFile(path: string): boolean {
  return /\.test\.tsx?$/.test(path);
}

describe("the scan flags each forbidden use (fixtures, so the scan itself is proved)", () => {
  const fixtureFile = "packages/access-model/fixture.ts";

  it("bi_17 flags an import from services/bff/", () => {
    const source = 'import { checkHubGroups } from "../../services/bff/src/auth/hub-groups";\n';
    expect(boundaryBreaksInAccessModel(fixtureFile, source)).toEqual(["imports ../../services/bff/src/auth/hub-groups"]);
  });

  it("bi_17 flags an import of node:tls", () => {
    expect(boundaryBreaksInAccessModel(fixtureFile, 'import { connect } from "node:tls";\n')).toEqual(["imports node:tls"]);
  });

  it("bi_17 flags an import of undici", () => {
    expect(boundaryBreaksInAccessModel(fixtureFile, 'import { request } from "undici";\n')).toEqual(["imports undici"]);
  });

  it("bi_17 flags a call to the global fetch", () => {
    expect(boundaryBreaksInAccessModel(fixtureFile, 'export const reply = fetch("https://example.invalid");\n')).toEqual(["calls fetch"]);
  });

  it("bi_17 allows the canonical model and ajv", () => {
    const source = 'import { SCHEMAS } from "../canonical-model/schemas";\nimport Ajv from "ajv";\n';
    expect(boundaryBreaksInAccessModel(fixtureFile, source)).toEqual([]);
  });

  it("r_16 flags a mock file that imports the access model", () => {
    const source = 'import { canSee } from "../../packages/access-model";\n';
    expect(mockImportsAccessModel("mocks/record-store/access-rules.ts", source)).toBe(true);
    expect(mockImportsAccessModel("mocks/record-store/access-rules.ts", 'import { x } from "./columns";\n')).toBe(false);
  });
});

describe("the access model keeps to its boundary (DEC-F006-18, FR-011)", () => {
  it("fr_011 the package entry packages/access-model/index.ts exists", () => {
    expect(existsSync(join(ACCESS_MODEL_FOLDER, "index.ts"))).toBe(true);
  });

  it("fr_011 no non-test file under packages/access-model/ imports an outer layer or a network module, or calls fetch", () => {
    const files = existsSync(ACCESS_MODEL_FOLDER) ? typeScriptFilesUnder(ACCESS_MODEL_FOLDER).filter((file) => !isTestFile(file)) : [];
    const breaks = files.flatMap((file) => boundaryBreaksInAccessModel(file, readFileSync(file, "utf8")).map((found) => `${file}: ${found}`));
    expect(breaks).toEqual([]);
  });

  it("r_16 no file under mocks/ imports packages/access-model/", () => {
    const offenders = typeScriptFilesUnder("mocks").filter((file) => mockImportsAccessModel(file, readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
