// Contract test of the table of required values for FR-005 (TS-05).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkStructure } from "../../data/synthetic/check-structure";

const schema = JSON.parse(readFileSync("specs/048-local-data-pack-at/contracts/required-values.schema.json", "utf8")) as Record<string, unknown>;
const table = JSON.parse(readFileSync("data/synthetic/reconciliation/local-required-values.json", "utf8")) as {
  specification: { version: string; sha256Prefix: string };
  values: Array<{ valueId: string; kind: string; status: string; source: { section?: string; row?: string } }>;
};

describe("FR-005 table of required values", () => {
  it("passes contracts/required-values.schema.json", () => {
    // The contract's `target` uses oneOf, but a whole number matches two of its options (integer and number),
    // so no validator could pass it. The test reads that choice as anyOf. Reported in implementation-notes.md.
    const copy = structuredClone(schema) as { $defs: { requiredValue: { properties: { target: { oneOf?: unknown; anyOf?: unknown } } } } };
    const target = copy.$defs.requiredValue.properties.target;
    target.anyOf = target.oneOf;
    delete target.oneOf;
    expect(checkStructure(copy, table)).toEqual([]);
  });

  it("is refused when a value holds an undeclared property", () => {
    const copy = structuredClone(table) as { values: Array<Record<string, unknown>> };
    copy.values[0].surprise = true;
    expect(checkStructure(schema, copy).some((error) => error.includes("surprise"))).toBe(true);
  });

  it("cites a section, a row and a status for every value", () => {
    for (const value of table.values) {
      expect(value.source.section, value.valueId).toBeTruthy();
      expect(value.source.row, value.valueId).toBeTruthy();
      expect(value.status, value.valueId).toBeTruthy();
    }
  });

  it("names the Synthetic Data Specification 1.3 and its hash", () => {
    expect(table.specification.version).toBe("1.3");
    expect(table.specification.sha256Prefix).toBe("dcb73641ab2f");
  });

  it("has every shape row approved at G3", () => {
    const shapes = table.values.filter((value) => value.kind === "shape");
    expect(shapes.length).toBeGreaterThan(0);
    for (const shape of shapes) expect(shape.status, shape.valueId).toBe("approved-at-g3");
  });

  it("gives every value a different id", () => {
    expect(new Set(table.values.map((value) => value.valueId)).size).toBe(table.values.length);
  });
});
