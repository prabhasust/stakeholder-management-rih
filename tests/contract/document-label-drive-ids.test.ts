// CR-F007-02 (convergence feedback 1, item 1; G02-F007-01 option a): F-008's pack-additions schema and F-048's
// local-pack schema accept a document label's drive and item ids in both forms. The old forms (SIM-DRIVE-nn,
// SIM-ITEM-nnn) still pass, so the change is additive; the new forms (drive-{scope}, sim-{itemId}) are FR-033's one
// drive per scope, with the same id as the document in sys-004. Anything else is still refused.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SCHEMAS = {
  "F-008 pack-additions documentLabelItems": "specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json",
  "F-048 local-pack documentLabel": "specs/048-local-data-pack-at/contracts/local-pack.schema.json",
};

interface FieldSchema { type?: string; pattern?: string }

/** The first object schema, anywhere in the file, that declares both driveId and itemIdInDrive. */
function labelFieldsOf(schema: unknown): { driveId: FieldSchema; itemIdInDrive: FieldSchema } {
  const queue: unknown[] = [schema];
  while (queue.length > 0) {
    const node = queue.shift();
    if (node === null || typeof node !== "object") continue;
    const properties = (node as { properties?: Record<string, FieldSchema> }).properties;
    if (properties?.driveId && properties.itemIdInDrive) return { driveId: properties.driveId, itemIdInDrive: properties.itemIdInDrive };
    queue.push(...Object.values(node));
  }
  throw new Error("No schema declares driveId and itemIdInDrive together");
}

/** True when the value passes the field's schema (a string that matches its pattern). */
function passes(field: FieldSchema, value: string): boolean {
  return field.type === "string" && typeof field.pattern === "string" && new RegExp(field.pattern, "u").test(value);
}

describe("CR-F007-02 a document label's drive and item ids validate in both forms", () => {
  for (const [name, path] of Object.entries(SCHEMAS)) {
    const fields = labelFieldsOf(JSON.parse(readFileSync(path, "utf8")));

    it(`${name}: the old forms still pass`, () => {
      expect(passes(fields.driveId, "SIM-DRIVE-01")).toBe(true);
      expect(passes(fields.itemIdInDrive, "SIM-ITEM-001")).toBe(true);
    });

    it(`${name}: the one-drive-per-scope forms pass`, () => {
      expect(passes(fields.driveId, "drive-network")).toBe(true);
      expect(passes(fields.driveId, "drive-retail-facing")).toBe(true);
      expect(passes(fields.itemIdInDrive, "sim-LETTERS-001")).toBe(true);
      expect(passes(fields.itemIdInDrive, "sim-DOCF-003")).toBe(true);
    });

    it(`${name}: any other form is still refused`, () => {
      for (const value of ["", "drive-", "DRIVE-network", "drive-network/x", "SIM-DRIVE-1"]) expect(passes(fields.driveId, value), value).toBe(false);
      for (const value of ["", "sim-", "sim-ab", "sim-letters-001", "SIM-ITEM-01", "sim-LETTERS-001/x"]) expect(passes(fields.itemIdInDrive, value), value).toBe(false);
    });
  }
});
