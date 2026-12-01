// Wider-backend catalogue coverage tests for FR-011 and FR-014.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("FR-014 wider-backend coverage", () => {
  it("provides seeds for catalogue targets except the two scripted exceptions", () => {
    const seedNames = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(seedNames).toContain("sys-006.json");
    expect(seedNames).toContain("sys-009.json");
    expect(seedNames).not.toContain("sys-011.json");
    expect(seedNames).not.toContain("sys-012.json");
  });
});
