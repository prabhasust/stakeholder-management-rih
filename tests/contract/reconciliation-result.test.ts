// Contract test of the reconciliation result for FR-006: `--json` output follows reconciliation-result.schema.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkStructure } from "../../data/synthetic/check-structure";
import { runReconcileCommand } from "../../data/synthetic/reconcile-local-pack";

const schema = JSON.parse(readFileSync("specs/048-local-data-pack-at/contracts/reconciliation-result.schema.json", "utf8")) as Record<string, unknown>;

function reconcileJson(): { exitCode: number; result: { outcome: string; values: Array<Record<string, unknown>> } } {
  let out = "";
  const exitCode = runReconcileCommand(
    ["--pack", "data/synthetic/generated", "--seeds", "data/synthetic/seeds", "--required-values", "data/synthetic/reconciliation/local-required-values.json", "--json"],
    { stdout: (text) => { out += text; }, stderr: () => undefined },
  );
  return { exitCode, result: JSON.parse(out) as { outcome: string; values: Array<Record<string, unknown>> } };
}

describe("FR-006 reconciliation result contract", () => {
  const { exitCode, result } = reconcileJson();

  it("passes reconciliation-result.schema.json", () => {
    expect(checkStructure(schema, result)).toEqual([]);
    expect(exitCode).toBe(0);
    expect(result.outcome).toBe("pass");
  });

  it("gives each value an id, a kind, the required figure, the found figure, an outcome and a reason", () => {
    expect(result.values.length).toBeGreaterThan(50);
    for (const value of result.values) {
      for (const field of ["valueId", "kind", "required", "found", "outcome", "reason"]) expect(value, String(value.valueId)).toHaveProperty(field);
    }
  });

  it("labels the stakeholder rows as coarse at Local size", () => {
    for (const valueId of ["SH-STAKEHOLDERS-MINORITY-HALF", "SH-STAKEHOLDERS-NONE"]) {
      const value = result.values.find((entry) => entry.valueId === valueId);
      expect(value?.reason, valueId).toMatch(/coarse at Local size/);
    }
  });
});
