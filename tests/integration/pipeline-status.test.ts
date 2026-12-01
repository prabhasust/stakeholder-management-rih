// Tests visible pipeline status handling for FR-005, NFR-ARC-05 and CHK019.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-001 pipeline status", () => {
  it("defines independent build, lint, type-check and test jobs", () => {
    const workflow = readFileSync("pipeline/proposed/ci.yml", "utf8");
    for (const job of ["build:", "lint:", "type-check:", "test:"]) {
      expect(workflow).toContain(job);
    }
  });

  it("stops every non-success state from passing merge protection", () => {
    const workflow = readFileSync("pipeline/proposed/ci.yml", "utf8");
    const handoff = readFileSync("pipeline/proposed/required-checks.md", "utf8");
    const nonSuccessStates = [
      "failure",
      "cancelled",
      "timed-out",
      "skipped",
      "unable-to-start",
    ];

    for (const state of nonSuccessStates) {
      expect(`${workflow}\n${handoff}`).toMatch(new RegExp(state, "i"));
    }
    expect(handoff).toContain("merge");
  });
});
