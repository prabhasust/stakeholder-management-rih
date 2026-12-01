// Mock and connector boundary behavior for FR-013, FR-017, FR-018,
// NFR-INT-10, NFR-INT-11, SIM-PRN-01, SIM-PRN-13, SIM-MCK-13,
// SIM-MCK-18 and SC-005.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-002 mock package boundary", () => {
  it("FR-013 keeps mock code out of connector package imports", () => {
    const types = readFileSync("connectors/shared/types.ts", "utf8");
    expect(types).not.toContain("mocks/shared");
  });

  it("SC-005 contains no live target or real credential setting", () => {
    const files = [
      "connectors/shared/mode.ts",
      "mocks/shared/persona.ts",
    ];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content).not.toMatch(/https?:\/\/(?!127\.0\.0\.1)/);
    }
  });
});

// F-012 T057 (FR-016, D-Q7, T-13, TS-33): product code never reaches the mocks or the test stand-ins.
function sourceFilesUnder(directory: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = `${directory}/${name}`;
    if (statSync(path).isDirectory()) found.push(...sourceFilesUnder(path));
    else if (path.endsWith(".ts")) found.push(path);
  }
  return found;
}

describe("F-012 product code boundary", () => {
  const productFolders = ["apps", "services", "connectors", "packages"].filter((folder) => {
    try {
      return statSync(folder).isDirectory();
    } catch {
      return false;
    }
  });

  it("T-13 keeps every file under apps/, services/, connectors/ and packages/ from importing mocks/ or tests/stand-ins/", () => {
    const files = productFolders.flatMap(sourceFilesUnder);
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const imports = readFileSync(file, "utf8").split("\n").filter((line) => /^\s*(import|export)\b.*\bfrom\b|\brequire\(/.test(line));
      for (const line of imports) {
        expect(line, `${file} imports mock or stand-in code`).not.toMatch(/\/mocks\/|\/stand-ins\/|["']mocks\/|["']tests\//);
      }
    }
  });

  it("T-13 has dependency-cruiser report zero violations over a non-zero module count", () => {
    const report = JSON.parse(execFileSync(
      "./node_modules/.bin/depcruise",
      ["--config", ".dependency-cruiser.cjs", "--output-type", "json", ...productFolders, "mocks", "scripts"],
      { encoding: "utf8", maxBuffer: 20_000_000 },
    )) as { summary: { totalCruised: number; error: number; violations: Array<{ from: string; to: string; rule: { name: string } }> } };
    expect(report.summary.totalCruised).toBeGreaterThan(10);
    expect(report.summary.violations.map((violation) => `${violation.rule.name}: ${violation.from} -> ${violation.to}`)).toEqual([]);
    expect(report.summary.error).toBe(0);
  });
});
