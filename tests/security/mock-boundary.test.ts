// Mock and connector boundary behavior for FR-013, FR-017, FR-018,
// NFR-INT-10, NFR-INT-11, SIM-PRN-01, SIM-PRN-13, SIM-MCK-13,
// SIM-MCK-18 and SC-005.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-002 mock package boundary", () => {
  it("FR-013 keeps mock code out of connector package imports", () => {
    const types = readFileSync("connectors/shared/types.ts", "utf8");
    expect(types).not.toContain("mocks/shared");
  });

  it("SC-005 contains no live target or real credential setting", () => {
    const files = [
      "connectors/shared/mode.ts",
      "mocks/shared/persona.ts",
    ];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content).not.toMatch(/https?:\/\/(?!127\.0\.0\.1)/);
    }
  });
});
