// F-003 integration with the existing F-002 seed loader for FR-008.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { MockRunManager } from "../../mocks/shared/run-manager";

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
  it("starts a mock run from every re-derived seed, at pack version 1.1.0", () => {
    const manager = new MockRunManager();
    const seedNames = readdirSync("data/synthetic/seeds")
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.replace(".json", ""));
    expect(seedNames).toHaveLength(24);
    for (const seedName of seedNames) {
      const run = manager.create("MOCK-TEST-PERSONA", seedName);
      expect(run.seed.packVersion, seedName).toBe("1.1.0");
      expect(run.seed.records?.length, seedName).toBeGreaterThan(0);
    }
  });
});
