// SYS/CON seed contract tests for FR-007 and FR-008.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reconcileCatalogueSeeds } from "../../data/synthetic/reconcile-seeds";

describe("FR-007 SYS and CON seed mapping", () => {
  it("keeps SYS-006 and CON-08 aligned in the generated seed", () => {
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as Record<string, unknown>;
    expect(seed.targetSysId).toBe("SYS-006");
    expect(seed.targetConId).toBe("CON-08");
  });

  it("FR-008 reconciles every generated seed against the pack and catalogue", () => {
    const seedPaths = readdirSync("data/synthetic/seeds")
      .filter((name) => name.endsWith(".json"))
      .map((name) => `data/synthetic/seeds/${name}`);
    const reconciliation = reconcileCatalogueSeeds(
      "governance/semantics/integration-catalogue.yaml",
      seedPaths,
    );

    expect(reconciliation.isReconciled).toBe(true);
    expect(reconciliation.missingTargets).toEqual([]);
    expect(reconciliation.mismatchedTargets).toEqual([]);
  });
});
