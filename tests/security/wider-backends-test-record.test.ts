// F-042 T031 (T-BLK-03; FR-018, NFR-INT-05, NFR-SEC-D01, DEC-F042-21): the test-only approved list. `catalogueRecordForTest` lets a
// test give a connector an approved data class and a location in place of the catalogue's own, which records none (OI-01). It may be
// named only where a connector accepts it (its `index.ts`) and under tests/. No other file passes it, and the started system's
// definition never does, so the product always reads the real catalogue and stays blocked until a person records a class.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOTS = ["apps", "connectors", "mocks", "packages", "scripts", "services", "tools"];
const NOT_SOURCE = ["node_modules", "dist", "build", "coverage", "test-results", ".git"];
const SOURCE_FILE = /\.(ts|tsx|js|mjs|cjs)$/;
const NAME = "catalogueRecordForTest";
/** The three factories that accept it. They are where it is declared and read; nothing else may name it. */
const ACCEPTING = ["connectors/data-warehouse/index.ts", "connectors/reference-database/index.ts", "connectors/reporting-tool/index.ts"];

function sourceFiles(folder: string): string[] {
  let entries;
  try { entries = readdirSync(folder, { withFileTypes: true }); } catch { return []; }
  return entries.flatMap((entry) => {
    if (entry.isDirectory()) return NOT_SOURCE.includes(entry.name) ? [] : sourceFiles(join(folder, entry.name));
    return SOURCE_FILE.test(entry.name) ? [join(folder, entry.name)] : [];
  });
}

/** Every file outside tests/ that names the option and is not one of the three factories. */
const strays = (files: string[]): string[] => files.filter((path) => !ACCEPTING.includes(path) && readFileSync(path, "utf8").includes(NAME));

describe("T-BLK-03 the test-only approved list", () => {
  it("is named by no file outside tests/ except the three factories that accept it", () => {
    const files = ROOTS.flatMap(sourceFiles);
    expect(files.length).toBeGreaterThan(100);
    expect(ACCEPTING.every((path) => files.includes(path))).toBe(true);
    expect(strays(files)).toEqual([]);
  });

  it("is never passed by the started system's definition or the backend start", () => {
    for (const path of ["scripts/local-system/system-definition.ts", "scripts/simulated-wider-backend-services.ts", "services/bff/src/start-backend.ts", "services/bff/src/server.ts"]) {
      expect(readFileSync(path, "utf8").includes(NAME), path).toBe(false);
    }
  });

  it("would be caught: a planted file that passes it is found (the mutation)", () => {
    const planted = join("scripts", "zz-planted-for-test-record.ts");
    writeFileSync(planted, `export const bad = { ${NAME}: { approvedDataClasses: ["general"] } };\n`);
    try {
      expect(strays(ROOTS.flatMap(sourceFiles))).toEqual([planted]);
    } finally {
      rmSync(planted, { force: true });
    }
  });
});
