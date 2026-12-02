// FR-006, FR-018, FR-019, SIM-CON-02, SIM-CON-06, SIM-CON-07, SIM-CON-10: what CON-01 is delivered with.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const spec = "specs/004-sign-in-with-entra";

function sourceFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  }).filter((path) => /\.tsx?$/.test(path));
}

describe("CON-01 delivery", () => {
  it("its README links the connector specification", () => {
    const readme = readFileSync("connectors/entra-directory/README.md", "utf8");
    expect(readme).toContain("connector-specification-con-01.md");
    expect(existsSync(`${spec}/connector-specification-con-01.md`)).toBe(true);
  });

  it("the contract file, the mapping file and the tests exist", () => {
    for (const path of [
      `${spec}/contracts/identity-mock.openapi.yaml`,
      "connectors/entra-directory/graph-mapping.ts",
      "tests/contract/con-01-contract.test.ts",
      "tests/integration/con-01-faults.test.ts",
      "tests/unit/con-01-data-class.test.ts",
      "tests/unit/con-01-modes.test.ts",
      "tests/integration/con-01-request-id.test.ts",
    ]) expect(existsSync(path), path).toBe(true);
  });

  it("CON-01 and the identity mock are in separate folders and neither imports the other", () => {
    for (const path of sourceFiles("connectors/entra-directory")) {
      expect(readFileSync(path, "utf8"), path).not.toMatch(/from\s+["'][./]*\/?mocks\//);
    }
    for (const path of sourceFiles("mocks/identity")) {
      expect(readFileSync(path, "utf8"), path).not.toMatch(/connectors\/entra-directory/);
    }
  });

  it("connectors/README.md lists CON-01's service identity, its read-only permission and why no user is present", () => {
    const readme = readFileSync("connectors/README.md", "utf8");
    const row = readme.split("\n").find((line) => line.includes("CON-01"));
    expect(row).toBeDefined();
    expect(row).toMatch(/service/i);
    expect(row).toContain("Directory.Read.All");
    expect(row).toMatch(/no user is present/i);
  });
});
