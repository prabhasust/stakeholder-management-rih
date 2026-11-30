// Tests merge-protection hand-off for FR-005 and CHK020.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-001 merge protection", () => {
  it("names every exact required check", () => {
    const handoff = readFileSync("pipeline/proposed/required-checks.md", "utf8");
    for (const check of ["build", "lint", "type-check", "test"]) {
      expect(handoff).toContain(`\`${check}\``);
    }
  });
});
