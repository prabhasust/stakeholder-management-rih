// Verifies FR-001, BI-004, BI-005, SIM-PRN-05, FR-006, NFR-ARC-06 and SC-001.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

const requiredAreas = [
  "apps/web",
  "services/bff",
  "services/background",
  "connectors",
  "mocks",
  "contracts",
  "infra",
  "data",
  "tests",
];

describe("F-001 repository layout", () => {
  it("repository layout includes every required work area", () => {
    for (const area of requiredAreas) {
      expect(existsSync(area), `${area} is missing`).toBe(true);
    }
  });
});
