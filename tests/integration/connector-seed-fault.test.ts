// Catalogue target and fault-mode reconciliation for FR-008 and FR-014.
import { describe, expect, it } from "vitest";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";

describe("FR-014 catalogue seed fault reconciliation", () => {
  it("has one seed for each 24 data-holding targets represented here", () => {
    // Mock seeds only: F-009's sys-001-changes.json sits beside them but is not a target's seed.
    const seeds = mockSeedFileNames("data/synthetic/seeds");
    expect(seeds.length).toBe(24);
  });
});
