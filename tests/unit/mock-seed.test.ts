// Seed derivation and mismatch tests for FR-007 and FR-008.
import { describe, expect, it } from "vitest";
import { deriveMockSeed, reconcileSeedWithPack } from "../../data/synthetic/derive-seeds";

describe("FR-007 mock seed derivation", () => {
  it("creates the matching seed form for a pack item", () => {
    const seed = deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", [
      { itemId: "item-1", kind: "interaction", scope: "general", sensitivity: "general", realInterfaceForm: { topic: "meeting" }, mockSeedForm: { topic: "meeting" }, simulatedMarking: true },
    ]);

    expect(seed.records[0]?.mockSeedForm).toEqual({ topic: "meeting" });
  });
});

describe("FR-008 seed mismatch", () => {
  it("rejects seed items absent from the source pack", () => {
    const matches = reconcileSeedWithPack(
      { packId: "pack-1", packVersion: "v1.0.0", items: [{ itemId: "item-1", kind: "interaction", scope: "general", sensitivity: "general", realInterfaceForm: {}, mockSeedForm: {}, simulatedMarking: true }] },
      { seedName: "sys-006", packId: "pack-1", packVersion: "v1.0.0", targetSysId: "SYS-006", targetConId: "CON-08", records: [] },
    );

    expect(matches).toBe(false);
  });

  it("rejects a wrong pack version", () => {
    const seed = deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", [
      { itemId: "item-1", kind: "interaction", scope: "general", sensitivity: "general", realInterfaceForm: {}, mockSeedForm: {}, simulatedMarking: true },
    ]);
    seed.packVersion = "v9.9.9";

    expect(reconcileSeedWithPack(
      { packId: "pack-1", packVersion: "v1.0.0", items: [{ itemId: "item-1", kind: "interaction", scope: "general", sensitivity: "general", realInterfaceForm: {}, mockSeedForm: {}, simulatedMarking: true }] },
      seed,
    )).toBe(false);
  });

  it("rejects a wrong item id", () => {
    const seed = deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", [
      { itemId: "item-1", kind: "interaction", scope: "general", sensitivity: "general", realInterfaceForm: {}, mockSeedForm: {}, simulatedMarking: true },
    ]);
    seed.records[0].itemId = "wrong-item";

    expect(reconcileSeedWithPack(
      { packId: "pack-1", packVersion: "v1.0.0", items: [{ itemId: "item-1", kind: "interaction", scope: "general", sensitivity: "general", realInterfaceForm: {}, mockSeedForm: {}, simulatedMarking: true }] },
      seed,
    )).toBe(false);
  });

  it("rejects a malformed seed", () => {
    expect(reconcileSeedWithPack(
      { packId: "pack-1", packVersion: "v1.0.0", items: [{ itemId: "item-1", kind: "interaction", scope: "general", sensitivity: "general", realInterfaceForm: {}, mockSeedForm: {}, simulatedMarking: true }] },
      { seedName: "", packId: "pack-1", packVersion: "v1.0.0", targetSysId: "", targetConId: "", records: null as unknown as [] },
    )).toBe(false);
  });
});
