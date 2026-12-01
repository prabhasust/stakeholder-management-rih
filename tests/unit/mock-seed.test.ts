// Seed derivation and mismatch tests for FR-007 and FR-008 (F-003), updated by F-048:
// a seed holds the items routed to it, so each test item names its seed (ADR-F048-02).
import { describe, expect, it } from "vitest";
import { deriveMockSeed, reconcileSeedWithPack } from "../../data/synthetic/derive-seeds";
import type { PackItem } from "../../data/synthetic/types";

function packItem(itemId: string, realInterfaceForm: Record<string, unknown> = {}): PackItem {
  return {
    itemId,
    kind: "interaction",
    scope: "general",
    sensitivity: "general",
    realInterfaceForm,
    mockSeedForm: realInterfaceForm,
    simulatedMarking: true,
    dateOffsetDays: 0,
    seedTargets: ["SYS-006"],
    permittedViewers: ["MOCK-READONLY-PERSONA"],
  };
}

describe("FR-007 mock seed derivation", () => {
  it("creates the matching seed form for a pack item", () => {
    const seed = deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", [packItem("item-1", { topic: "meeting" })]);

    expect(seed.records[0]?.mockSeedForm).toEqual({ topic: "meeting" });
  });

  it("leaves out an item that is routed to another seed", () => {
    const other = { ...packItem("item-2"), seedTargets: ["SYS-002"] };
    const seed = deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", [packItem("item-1"), other]);

    expect(seed.records.map((record) => record.itemId)).not.toContain("item-2");
  });
});

describe("FR-008 seed mismatch", () => {
  const pack = { packId: "pack-1", packVersion: "v1.0.0", items: [packItem("item-1")] };

  it("rejects seed items absent from the source pack", () => {
    const matches = reconcileSeedWithPack(pack, { seedName: "sys-006", packId: "pack-1", packVersion: "v1.0.0", targetSysId: "SYS-006", targetConId: "CON-08", records: [] });

    expect(matches).toBe(false);
  });

  it("accepts a seed derived from the pack", () => {
    expect(reconcileSeedWithPack(pack, deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", pack.items))).toBe(true);
  });

  it("rejects a wrong pack version", () => {
    const seed = deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", pack.items);
    seed.packVersion = "v9.9.9";

    expect(reconcileSeedWithPack(pack, seed)).toBe(false);
  });

  it("rejects a wrong item id", () => {
    const seed = deriveMockSeed("SYS-006", "CON-08", "v1.0.0", "pack-1", pack.items);
    seed.records[0].itemId = "wrong-item";

    expect(reconcileSeedWithPack(pack, seed)).toBe(false);
  });

  it("rejects a malformed seed", () => {
    expect(reconcileSeedWithPack(
      pack,
      { seedName: "", packId: "pack-1", packVersion: "v1.0.0", targetSysId: "", targetConId: "", records: null as unknown as [] },
    )).toBe(false);
  });
});
