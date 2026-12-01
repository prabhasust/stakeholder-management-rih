// Mock-only and answer-key boundary tests for NFR-002 and NFR-003 (F-003), updated by F-048:
// SYS-018 holds the five write attempts in its question set (connector-seed-specifications.md), so it may
// carry the question-set field names like SYS-009 does.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SEEDS_WITH_QUESTION_SETS = ["sys-009.json", "sys-018.json"];

describe("NFR-002 synthetic package boundary", () => {
  it("keeps generated seeds marked as mock fixtures and answer keys out of runtime seeds", () => {
    const seeds = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBeGreaterThan(0);
    for (const seedName of seeds) {
      const seed = readFileSync(`data/synthetic/seeds/${seedName}`, "utf8");
      expect(seed).not.toContain("writingAuditTrail");
      if (!SEEDS_WITH_QUESTION_SETS.includes(seedName)) {
        expect(seed).not.toContain("agreedAnswer");
        expect(seed).not.toContain("sourceReferences");
      }
    }
  });
});
