// F-041 T012: T-SEC-01 (SIM-MCK-18): the SaaS mock is in no client deployment, and no product file imports a mock.
// Regression guard: true when written, so the last test shows the search is not blind.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PRODUCT_FOLDERS = ["apps", "services", "connectors", "packages"];

function filesUnder(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" || entry.name === "dist" ? [] : filesUnder(path);
    return [path];
  });
}

const importsAMock = (source: string): boolean => /(from\s+|import\s*\(\s*)["'][^"']*\/mocks\//.test(source);

describe("T-SEC-01 the mock is test code only (regression guard)", () => {
  it("is named in no infrastructure file", () => {
    const naming = filesUnder("infra").filter((path) => readFileSync(path, "utf8").includes("saas-product"));

    expect(naming).toEqual([]);
  });

  it("is imported by no product file", () => {
    const sources = PRODUCT_FOLDERS.flatMap(filesUnder).filter((path) => /\.(ts|tsx)$/.test(path) && !/\.(test|spec)\./.test(path));

    expect(sources.filter((path) => importsAMock(readFileSync(path, "utf8")))).toEqual([]);
  });

  it("is not blind: a planted import is seen", () => {
    expect(importsAMock('import { createSaasProductMock } from "../../mocks/saas-product/server";')).toBe(true);
  });
});
