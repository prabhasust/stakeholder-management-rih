// T014 (TS-39; FR-004, G3 item 2): every test that needs the running system starts it through one helper,
// tests/helpers/started-system.ts, so what a test starts is what `npm run start:local` starts. A test that calls one
// of the older start functions directly starts a different system and can pass while the product start is broken
// (the W1 failure). This guard names each test file that still does.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const THE_HELPER = join("tests", "helpers", "started-system.ts");
const OLD_START_FUNCTIONS = ["startLocalMockSuite", "startLocalSuite", "startLocalSimulation", "startBackgroundSimulated"];
// This file names the functions to look for them; it calls none of them.
const THIS_GUARD = join("tests", "unit", "start-helper-guard.test.ts");

/** Every TypeScript file under a folder. */
function typeScriptFilesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return typeScriptFilesUnder(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

/** The old start functions a file names as code (an import or a call), with comments left out. */
function oldStartsNamedIn(path: string): string[] {
  const code = readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  return OLD_START_FUNCTIONS.filter((name) => new RegExp(`\\b${name}\\b`).test(code));
}

describe("TS-39 only the shared helper starts the system", () => {
  it("fr_004 no test file other than the helper uses an older start function", () => {
    const offenders = typeScriptFilesUnder("tests")
      .filter((path) => path !== THE_HELPER && path !== THIS_GUARD)
      .map((path) => ({ path, names: oldStartsNamedIn(path) }))
      .filter((file) => file.names.length > 0)
      .map((file) => `${file.path} uses ${file.names.join(", ")}`);
    expect(offenders).toEqual([]);
  });
});
