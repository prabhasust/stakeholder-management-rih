// Tests the root lint, type-check and test commands for FR-003 and SC-002.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("F-001 root quality commands", () => {
  it("package manifest exposes lint, type-check and test at repository root", () => {
    const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(packageJson.scripts.lint).toBeDefined();
    expect(packageJson.scripts["type-check"]).toBeDefined();
    expect(packageJson.scripts.test).toBeDefined();
  });
});

describe("F-005 root quality commands cover packages/", () => {
  it("type check includes packages/ and lint paths include packages", () => {
    // tsconfig.json has comments (F-004), so it is read as text, not parsed as JSON.
    const includeLine = readFileSync("tsconfig.json", "utf8").split("\n").find((line) => line.trim().startsWith('"include"')) ?? "";
    expect(includeLine).toContain('"packages/**/*.ts"');
    expect(readFileSync("scripts/run-quality-checks.ts", "utf8")).toContain('"packages"');
  });
});

describe("F-006 root quality commands cover packages/access-model and scripts/access (NFR-001)", () => {
  // The two folders are new in F-006; a probe file in each proves the root commands reach them.
  const probeFolders = ["packages/access-model/__probe", "scripts/access/__probe"];
  // A type error and an `any` (the one lint rule that fails the build) in the same probe file.
  const probeSource = "export const probe: number = 'not a number';\nexport const loose: any = 1;\n";

  function runQuality(command: string): string {
    const result = spawnSync("./node_modules/.bin/tsx", ["scripts/run-quality-checks.ts", command], { encoding: "utf8" });
    expect(result.status).not.toBe(0);
    return `${result.stdout}${result.stderr}`;
  }

  it("nfr_001 npm run type-check and npm run lint fail on a probe file in each new folder", () => {
    for (const folder of probeFolders) {
      mkdirSync(folder, { recursive: true });
      writeFileSync(`${folder}/probe.ts`, probeSource);
    }
    try {
      const typeCheckOutput = runQuality("type-check");
      expect(typeCheckOutput).toContain("packages/access-model/__probe/probe.ts");
      expect(typeCheckOutput).toContain("scripts/access/__probe/probe.ts");

      const lintOutput = runQuality("lint");
      expect(lintOutput).toContain("packages/access-model/__probe/probe.ts");
      expect(lintOutput).toContain("scripts/access/__probe/probe.ts");
    } finally {
      for (const folder of probeFolders) rmSync(folder, { recursive: true, force: true });
    }
  }, 300_000);
});

describe("F-004 root quality commands (NFR-001, FR-002)", () => {
  it("npm test collects no Playwright spec from tests/e2e", () => {
    // A Playwright spec run by Vitest would fail on import; the probe proves the exclusion works.
    const probeFolder = "tests/e2e/__probe";
    mkdirSync(probeFolder, { recursive: true });
    writeFileSync(`${probeFolder}/probe.spec.ts`, "export {};\n");
    try {
      const listing = spawnSync("./node_modules/.bin/vitest", ["list", "--filesOnly"], { encoding: "utf8" });
      expect(listing.status).toBe(0);
      expect(listing.stdout).not.toContain("tests/e2e/");
    } finally {
      rmSync(probeFolder, { recursive: true, force: true });
    }
  });

  it("npm test collects no test file from .sdd, where feature worktrees live", () => {
    // A run in the main folder would otherwise pick up the tests of every feature worktree.
    const probeFolder = ".sdd/__probe";
    mkdirSync(probeFolder, { recursive: true });
    writeFileSync(`${probeFolder}/probe.test.ts`, "export {};\n");
    try {
      const listing = spawnSync("./node_modules/.bin/vitest", ["list", "--filesOnly"], { encoding: "utf8" });
      expect(listing.status).toBe(0);
      expect(listing.stdout).not.toContain(".sdd/");
    } finally {
      rmSync(probeFolder, { recursive: true, force: true });
    }
  });

  it("npm run type-check fails on a deliberate type error in apps/web/src", () => {
    const probeFolder = "apps/web/src/__probe";
    mkdirSync(probeFolder, { recursive: true });
    writeFileSync(`${probeFolder}/type-error.tsx`, "export const probe: number = 'not a number';\n");
    try {
      const result = spawnSync("./node_modules/.bin/tsx", ["scripts/run-quality-checks.ts", "type-check"], {
        encoding: "utf8",
      });
      expect(result.status).not.toBe(0);
      expect(`${result.stdout}${result.stderr}`).toContain("apps/web/src/__probe/type-error.tsx");
    } finally {
      rmSync(probeFolder, { recursive: true, force: true });
    }
  }, 60_000);
});
