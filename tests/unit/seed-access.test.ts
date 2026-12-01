// Seed access metadata tests for FR-008 and SYN-SEED-02.
import { describe, expect, it } from "vitest";
import { createSeedAccessMetadata } from "../../data/synthetic/seed-access";

describe("FR-008 seed access metadata", () => {
  it("adds responsibility and permitted viewer fields", () => {
    const access = createSeedAccessMetadata("stakeholder:general", "general");
    expect(access.permittedViewers).toContain(access.responsiblePersonId);
  });
});
