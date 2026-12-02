// Seeded random stream tests for FR-004: the same inputs give the same draws, and no clock or chance is read.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createSeededRandom } from "../../data/synthetic/seeded-random";

function draws(seed: string, personId: string, count: number): number[] {
  const next = createSeededRandom(seed, personId);
  return Array.from({ length: count }, () => next());
}

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

describe("FR-004 seeded random stream", () => {
  it("gives the same 50 draws for the same seed and person", () => {
    expect(draws("2026-12-01", "GOV-001", 50)).toEqual(draws("2026-12-01", "GOV-001", 50));
  });

  it("gives a different sequence for another person", () => {
    expect(draws("2026-12-01", "GOV-001", 50)).not.toEqual(draws("2026-12-01", "GOV-002", 50));
  });

  it("keeps every draw in the range 0 up to 1", () => {
    expect(draws("2026-12-01", "EVO-003", 200).every((value) => value >= 0 && value < 1)).toBe(true);
  });

  it("reads no chance or clock outside the one named function", () => {
    const offenders = sourceFiles("data/synthetic").filter((path) => {
      if (path.endsWith("office-holder-list.ts")) return false;
      return /Math\.random|Date\.now|new Date\(\)/.test(readFileSync(path, "utf8"));
    });
    expect(offenders).toEqual([]);
  });

  it("confines the clock to readToday in the list reader", () => {
    const text = readFileSync("data/synthetic/office-holder-list.ts", "utf8");
    const clockLines = text.split("\n").filter((line) => /Date\.now|new Date\(\)/.test(line));
    expect(clockLines.length).toBeLessThanOrEqual(1);
    if (clockLines.length === 1) expect(text).toMatch(/function readToday[^{]*\{[^}]*(Date\.now|new Date\(\))/);
  });
});
