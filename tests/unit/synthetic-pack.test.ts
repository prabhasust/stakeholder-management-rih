// Synthetic pack determinism and prohibited-data tests for FR-003 and FR-004.
import { describe, expect, it } from "vitest";
import { canonicalJson, hashCanonicalJson } from "../../data/synthetic/canonical-json";
import { validatePackSafety } from "../../data/synthetic/validate-safety";

describe("FR-003 synthetic pack determinism", () => {
  it("serializes nested values identically and hashes fixed input", () => {
    const first = { z: 1, a: { b: 2, c: 3 } };
    const second = { a: { c: 3, b: 2 }, z: 1 };

    expect(canonicalJson(first)).toBe(canonicalJson(second));
    expect(hashCanonicalJson(first)).toBe(hashCanonicalJson(second));
  });
});

describe("FR-004 synthetic pack prohibited-data safety", () => {
  it("rejects real-style domains and identifiers", () => {
    const result = validatePackSafety({
      items: [{ itemId: "item-1", kind: "email", scope: "general", sensitivity: "general", realInterfaceForm: { text: "person@realagency.gov.au" }, mockSeedForm: {}, simulatedMarking: true }],
      syntheticPersons: [{ personId: "person-1", inventedName: "Ava Example", position: "Policy Officer", scope: "general", sensitivity: "general", actingRole: false, voiceProfile: {} }],
    });

    expect(result.isSafe).toBe(false);
  });
});
