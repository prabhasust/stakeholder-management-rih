// F-010 FR-027, NFR-SEC-D07, threats T-09 and T-17: the shell answer key is test material and never reaches the product.
// P10 GAP (recorded in implementation-notes.md): this guard passes when written, because nothing yet names the answer
// key, so it cannot be seen to fail first. It stays in the suite so that a later change cannot break the rule.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";

function sourceFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    const isCode = /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(name);
    const isTest = /\.(test|spec)\.[jt]sx?$/.test(name) || path.includes("/tests/") || path.includes("/__tests__/");
    return isCode && !isTest ? [path] : [];
  });
}

describe("the shell answer key stays out of product code (FR-027)", () => {
  it("is named by no file under apps/, services/, connectors/ or packages/, except tests", () => {
    const naming = ["apps", "services", "connectors", "packages"]
      .flatMap(sourceFiles)
      .filter((path) => /answer-key/.test(readFileSync(path, "utf8")));
    expect(naming).toEqual([]);
  });

  it("is not in the production web build: no DIR-USER identifier and no answer-key entry", async () => {
    const built = readBuiltFiles(await buildWebApp());
    for (const file of built) {
      expect(file.text, file.path).not.toMatch(/DIR-USER-\d{3}/);
      expect(file.text, file.path).not.toContain("SHELL-SIGN-IN-");
      expect(file.text, file.path).not.toContain("navigationSettingSha256");
    }
  }, 120000);

  it("is not in any seed the hub loads: no expected outcome, test id or navigation list from an answer key", () => {
    for (const name of readdirSync("data/synthetic/seeds").filter((file) => file.endsWith(".json"))) {
      const text = readFileSync(join("data/synthetic/seeds", name), "utf8");
      expect(text, name).not.toMatch(/"expectedOutcome"|"connectorTests"|"navigationItems"|SHELL-SIGN-IN-/);
    }
  });
});
