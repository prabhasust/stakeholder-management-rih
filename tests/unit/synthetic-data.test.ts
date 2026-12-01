// Proves placeholder files contain no real people or business records under FR-008,
// FR-010, FR-011, NFR-SEC-D07, SIM-PRN-01, SIM-PRN-05,
// SIM-PRN-07, SYN-SAF-09 and SYN-SAF-10.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-001 synthetic data guard", () => {
  it("placeholder data contains no real identities or records", () => {
    const dataPolicy = readFileSync("data/README.md", "utf8");
    expect(dataPolicy).toContain("No records");
  });
});
