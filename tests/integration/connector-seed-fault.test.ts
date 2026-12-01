// Catalogue target and fault-mode reconciliation for FR-008 and FR-014.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("FR-014 catalogue seed fault reconciliation", () => {
  it("has one seed for each 24 data-holding targets represented here", () => {
    const seeds = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(seeds.length).toBe(24);
  });
});
