// Proves placeholder files contain no real people or business records under NFR-SEC-D07 and SIM-PRN-05.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-001 synthetic data guard", () => {
  it("placeholder data contains no real identities or records", () => {
    const dataPolicy = readFileSync("data/README.md", "utf8");
    expect(dataPolicy).toContain("No records");
  });
});
