// Residency and external-AI disclosure tests for NFR-001 and NFR-003.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("NFR-003 synthetic package residency", () => {
  it("records the outside build-time writer but keeps mock seeds simulation-only", () => {
    const plan = readFileSync("specs/003-synthetic-data-pack-and/plan.md", "utf8");
    const pack = readFileSync("data/synthetic/generated/pack.json", "utf8");
    expect(plan).toContain("outside-AI");
    expect(pack).not.toContain("production extract");
  });
});
