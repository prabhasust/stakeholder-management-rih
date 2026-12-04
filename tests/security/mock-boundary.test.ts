// Mock and connector boundary behavior for FR-013, FR-017, FR-018,
// NFR-INT-10, NFR-INT-11, SIM-PRN-01, SIM-PRN-13, SIM-MCK-13,
// SIM-MCK-18 and SC-005.
import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";

function sourceFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  }).filter((path) => /\.(ts|tsx)$/.test(path));
}

// F-004, T126 (FR-007, FR-023, SIM-MCK-18, NFR-INT-10; threat T-23): the identity mock and the answer key are test
// support. Nothing that ships imports them, and no build output holds their code.
describe("F-004 identity mock boundary", () => {
  it("no file under apps, services or connectors imports anything from mocks/", () => {
    for (const folder of ["apps", "services", "connectors"]) {
      for (const path of sourceFiles(folder)) {
        expect(readFileSync(path, "utf8"), path).not.toMatch(/from\s+["'][./]*\/mocks\//);
      }
    }
  });

  it("nothing outside mocks/ and tests/ and scripts/ names the identity answer key", () => {
    for (const folder of ["apps", "services", "connectors", "mocks"]) {
      for (const path of sourceFiles(folder)) {
        expect(readFileSync(path, "utf8"), path).not.toMatch(/identity-answer-key/);
      }
    }
  });

  it("the backend's own import graph holds no file from mocks/", () => {
    const run = spawnSync(
      "./node_modules/.bin/depcruise",
      ["services/bff", "--config", ".dependency-cruiser.cjs", "--output-type", "json"],
      { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 },
    );
    const result = JSON.parse(run.stdout) as { modules: Array<{ source: string; dependencies: Array<{ resolved: string }> }>; summary: { totalCruised: number } };
    expect(result.summary.totalCruised).toBeGreaterThan(5);
    const reaching = result.modules.filter((module) => module.dependencies.some((dependency) => dependency.resolved.startsWith("mocks/")));
    expect(reaching.map((module) => module.source)).toEqual([]);
  });

  // F-009 T017 (T-20): the directory change route and the engine intake can change who has access in a run. They are
  // test control only: nothing that ships may reach them, by import or by name.
  it("T-20 no product file reaches the identity mock's change route or engine intake", () => {
    for (const folder of ["apps", "services", "connectors", "packages"]) {
      for (const path of sourceFiles(folder)) {
        const text = readFileSync(path, "utf8");
        expect(text, path).not.toMatch(/directory-change-route|identity-engine-intake|applyDirectoryChangeRoute|registerIdentityIntake/);
      }
    }
  });

  describe("the built web app", () => {
    let built: string;
    beforeAll(async () => {
      built = readBuiltFiles(await buildWebApp()).map((file) => file.text).join("\n");
    }, 120_000);

    it("holds no code from the identity mock", () => {
      for (const marker of ["createIdentityMockServer", "MOCK-KEY-", "identity-mock", "test-tokens", "issueTestToken"]) {
        expect(built.includes(marker), marker).toBe(false);
      }
    });
  });
});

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
    // The config's exclusions plus `__probe`: root-quality-commands.test.ts writes a short-lived probe file under
    // packages/ and scripts/ (F-006 T003), and a file that disappears mid-scan would fail this run for no reason.
    // A command-line --exclude replaces the config's, so the config's folders are repeated here.
    const exclude = "(^|/)(dist|build|generated|__probe)/";
    const report = JSON.parse(execFileSync(
      "./node_modules/.bin/depcruise",
      ["--config", ".dependency-cruiser.cjs", "--exclude", exclude, "--output-type", "json", ...productFolders, "mocks", "scripts"],
      { encoding: "utf8", maxBuffer: 20_000_000 },
    )) as { summary: { totalCruised: number; error: number; violations: Array<{ from: string; to: string; rule: { name: string } }> } };
    expect(report.summary.totalCruised).toBeGreaterThan(10);
    expect(report.summary.violations.map((violation) => `${violation.rule.name}: ${violation.from} -> ${violation.to}`)).toEqual([]);
    expect(report.summary.error).toBe(0);
  });
});
