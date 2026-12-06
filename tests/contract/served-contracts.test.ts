// T003 (TS-06; FR-003): every OpenAPI contract under specs/ is accounted for. Either the started system serves it
// (listed in scripts/local-system/served-contracts.ts with the part that serves it and its owning feature), or it is
// excluded there with a reason. A contract nobody listed is how a door goes unserved without anyone noticing.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EXCLUDED_CONTRACTS, SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";

/** Every `*.openapi.yaml` under specs/, as a path from the repository root. */
function openApiFilesUnderSpecs(): string[] {
  const found: string[] = [];
  const walk = (folder: string): void => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".openapi.yaml")) found.push(path);
    }
  };
  walk("specs");
  return found.sort();
}

describe("TS-06 every contract is served or excluded with a reason", () => {
  it("fr_003 no OpenAPI file under specs/ is left unlisted", () => {
    const listed = new Set([...SERVED_CONTRACTS.map((contract) => contract.path), ...EXCLUDED_CONTRACTS.map((contract) => contract.path)]);
    const unlisted = openApiFilesUnderSpecs().filter((path) => !listed.has(path));
    expect(unlisted).toEqual([]);
  });

  it("fr_003 every listed file exists, and none is both served and excluded", () => {
    const all = [...SERVED_CONTRACTS.map((contract) => contract.path), ...EXCLUDED_CONTRACTS.map((contract) => contract.path)];
    expect(all.filter((path) => !existsSync(path))).toEqual([]);
    expect(all.length).toBe(new Set(all).size);
  });

  it("fr_003 each served contract names the part that serves it and its owning feature", () => {
    for (const contract of SERVED_CONTRACTS) {
      expect(["backend", "background-service"], contract.path).toContain(contract.servedBy);
      expect(contract.feature, contract.path).toMatch(/^F-\d{3}$/);
    }
  });

  it("fr_003 each excluded contract gives a reason in words", () => {
    for (const contract of EXCLUDED_CONTRACTS) expect(contract.reason.length, contract.path).toBeGreaterThan(10);
  });
});
