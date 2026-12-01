// Tests the root lint, type-check and test commands for FR-003 and SC-002.
import { readFileSync } from "node:fs";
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
    const tsconfig = JSON.parse(readFileSync("tsconfig.json", "utf8")) as { include: string[] };
    expect(tsconfig.include).toContain("packages/**/*.ts");
    expect(readFileSync("scripts/run-quality-checks.ts", "utf8")).toContain('"packages"');
  });
});
