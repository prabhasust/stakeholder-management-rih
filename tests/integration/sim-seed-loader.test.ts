// Integration test: the shared seed loader loads sim- seeds: FR-032, SIM-MCK-15.
import { describe, expect, it } from "vitest";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { MockRunManager } from "../../mocks/shared/run-manager";

describe("F-043 sim- seed loading", () => {
  it("FR-032 loads sim-test-only-target from data/synthetic/generated/simulation/ into a mock run", () => {
    const run = new MockRunManager().create("MOCK-TEST-PERSONA", "sim-test-only-target");
    expect(run.seed.seedName).toBe("sim-test-only-target");
    expect(run.seed.marker).toBe("SIMULATED DATA");
    expect(run.seed.records?.length).toBeGreaterThan(0);
  });

  it("FR-032 turns each handed item into a seed record that keeps its scope and sensitivity", () => {
    const seed = loadMockSeed("sim-test-only-target");
    const record = seed.records?.[0] as { itemId: string; scope: string[]; sensitivity: string };
    expect(record.itemId).toMatch(/^PACK-ITEM-[0-9]{3,6}$/);
    expect(record.scope).toHaveLength(1);
    expect(["general", "sensitive", "restricted"]).toContain(record.sensitivity);
  });

  it("SIM-MCK-15 refuses an unknown sim- name", () => {
    expect(() => loadMockSeed("sim-not-a-seed")).toThrow("Synthetic seed not found");
  });

  it("SIM-MCK-15 refuses a name that tries to leave the folder", () => {
    expect(() => loadMockSeed("sim-../seeds/sys-002")).toThrow("Synthetic seed name is invalid");
  });

  it("FR-032 still loads the F-002 seeds unchanged", () => {
    expect(loadMockSeed("sys-002").seedName).toBe("sys-002");
  });
});
