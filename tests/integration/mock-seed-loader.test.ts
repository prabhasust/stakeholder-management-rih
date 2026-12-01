// F-003 integration with the existing F-002 seed loader for FR-008.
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
});
