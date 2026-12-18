// F-003 integration with the existing F-002 seed loader for FR-008.
import { readFileSync } from "node:fs";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import { describe, expect, it } from "vitest";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { systemPartNames } from "../../scripts/local-system/system-definition";

describe("FR-008 F-002 seed-loader integration", () => {
  it("loads a generated F-003 seed without a second loader", () => {
    const seed = loadMockSeed("sys-006");
    expect(seed.seedName).toBe("sys-006");
    expect(seed.targetSysId).toBe("SYS-006");
  });

  it("FR-008 creates real mock runs for SYS-006 and SYS-009 and reads their records", () => {
    const manager = new MockRunManager();
    const recordsMock = manager.create("MOCK-TEST-PERSONA", "sys-006");
    const assistantMock = manager.create("MOCK-TEST-PERSONA", "sys-009");

    expect(recordsMock.seed.records?.length).toBeGreaterThan(0);
    expect(assistantMock.seed.records?.length).toBeGreaterThan(0);
  });

  // F-012 T022 (FR-018, SC-007): after the pack changed, every mock still starts from its re-derived seed.
  // The version is the pack's own, read from its configuration, so a later pack version needs no edit here.
  it("starts a mock run from every re-derived seed, at the pack version", () => {
    const { packVersion } = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string };
    const manager = new MockRunManager();
    // Mock seeds only: F-009's sys-001-changes.json is the identity mock's input, not a run's seed.
    const seedNames = mockSeedFileNames("data/synthetic/seeds").map((name) => name.replace(".json", ""));
    expect(seedNames).toHaveLength(24);
    for (const seedName of seedNames) {
      // F-004: the identity seed starts only when a person has recorded an approved review (FR-033, H5). Until then it is
      // refused for that reason and no other; every other seed must start.
      if (seedName === "sys-001") {
        try {
          manager.create("MOCK-TEST-PERSONA", seedName);
        } catch (error) {
          expect((error as Error).message, seedName).toMatch(/review/);
        }
        continue;
      }
      const run = manager.create("MOCK-TEST-PERSONA", seedName);
      expect(run.seed.packVersion, seedName).toBe(packVersion);
      expect(run.seed.records?.length, seedName).toBeGreaterThan(0);
    }
  });

  // F-042: the warehouse, reference database and reporting seeds have their own mock parts, so the generic part list (one
  // readiness-only `mock-SYS-nnn` per seed) loses them. The seed count stays 24: the three seeds still exist and still load.
  it("makes no generic part for sys-016, sys-025 or sys-026, which have their own mocks", () => {
    const parts = systemPartNames();
    for (const sysId of ["SYS-016", "SYS-025", "SYS-026"]) expect(parts, sysId).not.toContain(`mock-${sysId}`);
    expect(mockSeedFileNames("data/synthetic/seeds")).toHaveLength(24);
  });

  // F-017 (ADR-F017-02): sys-002 and sys-021 are served by the outlook-mail and outlook-calendar parts, whose stores read
  // each record's owner; a record without one would be in nobody's mailbox or calendar.
  it("gives every sys-002 and sys-021 record an owner, the shape the Outlook mocks serve", () => {
    for (const seedName of ["sys-002", "sys-021"]) {
      const records = (loadMockSeed(seedName).records ?? []) as Array<{ itemId: string; ownerUserId?: string }>;
      const ordinary = records.filter((record) => !record.itemId.startsWith("FAULT-"));
      expect(ordinary.length, seedName).toBeGreaterThan(0);
      for (const record of ordinary) expect(record.ownerUserId, record.itemId).toEqual(expect.any(String));
    }
  });
});
