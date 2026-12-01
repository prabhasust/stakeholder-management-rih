// Static test of the reconciliation code for FR-005 (TS-05): it holds no target of its own.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync("data/synthetic/reconcile-local-pack.ts", "utf8");
const table = JSON.parse(readFileSync("data/synthetic/reconciliation/local-required-values.json", "utf8")) as { values: Array<{ target: unknown }> };

/** Source with comments and string literals removed, so only code numbers are left. */
function codeOnly(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/`(?:[^`\\]|\\.)*`/g, "``")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
}

/** Every number the table uses as a target, or inside a shape or placement rule. */
function targetsOfTable(): Set<number> {
  const found = new Set<number>();
  const visit = (value: unknown): void => {
    if (typeof value === "number") found.add(value);
    else if (value && typeof value === "object") Object.values(value).forEach(visit);
  };
  table.values.forEach((entry) => visit(entry.target));
  return found;
}

// Exit codes 0, 1 and 2 (contracts/generator-cli.md section 2) and the 0 and 1 of counting are allowed.
const ALLOWED = new Set([0, 1, 2]);

describe("FR-005 the reconciliation has no target of its own", () => {
  it("has no numeric literal that is a target in the table of required values", () => {
    const withoutToleranceLine = codeOnly(source).split("\n").filter((line) => !/TOLERANCE_POINTS/.test(line)).join("\n");
    const literals = [...withoutToleranceLine.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g)].map((match) => Number(match[0]));
    const targets = targetsOfTable();
    const offenders = [...new Set(literals)].filter((literal) => targets.has(literal) && !ALLOWED.has(literal));
    expect(offenders).toEqual([]);
  });

  it("takes the tolerance of 5 only from one named constant", () => {
    const lines = codeOnly(source).split("\n").filter((line) => /(?<![\w.])5(?![\w.])/.test(line));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/const TOLERANCE_POINTS = 5/);
  });

  it("reads no file but the three it is given", () => {
    // The first argument of each read is the path; the second ("utf8") is the encoding.
    const paths = [...source.matchAll(/readFileSync\(([^)]*)\)/g)].map((match) => match[1].split(",")[0]);
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) expect(path, "a read of a fixed path").not.toMatch(/["'`]/);
    expect(source).not.toMatch(/governance\/|synthetic-data-spec|data\/synthetic\//);
  });
});
