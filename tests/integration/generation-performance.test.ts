// Repeatability performance check for NFR-001.
import { describe, expect, it } from "vitest";
import { hashCanonicalJson } from "../../data/synthetic/canonical-json";

describe("NFR-001 repeatability performance", () => {
  it("computes repeated hashes within a small deterministic budget", () => {
    const value = { packId: "srih-f003-synthetic-pack", fixedSeed: "2026-12-01" };
    const start = performance.now();
    const first = hashCanonicalJson(value);
    const second = hashCanonicalJson(value);
    const elapsed = performance.now() - start;
    expect(first).toBe(second);
    expect(elapsed).toBeLessThan(1000);
  });
});
