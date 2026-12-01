// Deterministic pack rebuild test for FR-003.
import { describe, expect, it } from "vitest";
import { hashCanonicalJson } from "../../data/synthetic/canonical-json";

describe("FR-003 pack rebuild determinism", () => {
  it("returns identical hashes for identical fixed input", () => {
    const input = { fixedSeed: "2026-12-01", items: [{ itemId: "PACK-ITEM-001" }] };
    expect(hashCanonicalJson(input)).toBe(hashCanonicalJson(input));
  });
});
