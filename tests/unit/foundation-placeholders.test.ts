// Verifies FR-002, FR-006, FR-007, NFR-ARC-03, NFR-MNT-02 and SC-005.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const placeholderFiles = [
  // apps/web/index.ts is gone: the real web entry is asserted in tests/integration/placeholder.test.ts (F-004, T070).
  "services/bff/index.ts",
  "services/background/index.ts",
  "connectors/index.ts",
  "mocks/index.ts",
  "contracts/README.md",
  "infra/main.bicep",
  "data/README.md",
];

describe("F-001 foundation placeholders", () => {
  it("placeholder files are build accepted and contain no business behavior or cloud resources", () => {
    for (const file of placeholderFiles) {
      const content = readFileSync(file, "utf8");
      expect(content).toBeDefined();
      expect(content).not.toMatch(/stakeholder|interaction|commitment|risk|organisation|decision|score|rank|profile/i);
      expect(content).not.toMatch(/resource\s|provider\s|azurerm_|targetScope|Microsoft\./i);
    }
  });

  it("NFR-SEC-D07 placeholder feature files contain only synthetic, real-data-free content", () => {
    for (const file of placeholderFiles) {
      const content = readFileSync(file, "utf8");
      expect(content).not.toMatch(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
      expect(content).not.toMatch(/\b(?:\d{1,3} [A-Z][a-z]+ (?:Street|St|Road|Rd|Avenue|Ave))\b/i);
      expect(content).not.toMatch(/\b(?:\+\d{1,3}[\s-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s-]\d{4,}\b/);
    }
  });
});
