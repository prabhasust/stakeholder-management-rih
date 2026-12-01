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
