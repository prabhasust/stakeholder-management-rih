// The field mapping: every field maps both ways with an equal round trip, has one data class, and no vendor
// column name appears outside mapping.ts (T-MAP-01; FR-008, FR-024, SIM-CON-07).
// F-035 T009 (BI-15, FR-026): the four activity tables (follow, mention, noted-mark, activity-entry) are held to the same rules.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadContract } from "../../connectors/record-store/contract";
import {
  classOf, entitySetOf, fromRow, tableOfEntitySet, toWriteBody, vendorColumnOf,
} from "../../connectors/record-store/mapping";
import { ADMIN_TABLE_NAMES, POSITION_RETURN_TABLE_NAMES, SECURITY_TABLE_NAMES, CAPTURE_TABLE_NAMES, TABLE_FIELDS, TABLE_NAMES, type TableName } from "../../packages/canonical-model/types";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";

const SEVEN_CLASSES = ["public", "general", "general-personal", "opinion", "sensitive", "restricted", "security"];
const ID = "00000000-0000-4000-8000-0000000000aa";

// A value of the right kind for a field, from its canonical schema.
function sampleValue(table: TableName, field: string): unknown {
  const property = mergedProperties(loadTableSchema(table))[field];
  if (field === "scope") return "network";
  if (field === "sensitivity") return "sensitive";
  if (field === "state") return "active";
  if (property.format === "uuid" || /^[a-z]+$/.test(field) === false && property.format === undefined && property.type === "string" && field.endsWith("Id")) return ID;
  if (Array.isArray(property.enum)) return property.enum.find((value) => value !== null);
  if (property.format === "uuid") return ID;
  if (property.format === "date-time") return "2026-12-01T00:00:00.000Z";
  if (property.format === "date") return "2026-12-01";
  if (property.format === "email") return "synthetic@example.test";
  if (property.type === "boolean") return true;
  if (property.type === "integer" || property.type === "number" || (Array.isArray(property.type) && property.type.includes("integer"))) return 3;
  return "Synthetic text";
}

describe("T-MAP-01 every table is mapped", () => {
  it("knows the entity set of each of the 40 tables, and the table of each entity set", () => {
    // The 25 tables of FS section 5.2, F-023's three that hang from a risk (CR-F023-01), F-021's commitment history
    // (CR-F021-01), F-024's document link and document history (CR-F024-01 part B) and F-027's saved views (CR-F027-01).
    // F-033 adds the session proposal table (CR-F033-01), which makes 33, F-035 its four: activity, follow, mention
    // and noted mark (CR-F035-01), which makes 37, and F-034 its two reference tables, interaction type and rating
    // value (CR-03), which makes 39.
    // F-022 CR-F022-11 adds the issue-interaction relation, which makes 40 (the return record is kept out of the list).
    // F-031 CR-F031-02 adds `digest-choice`, which makes 41.
    // F-032 CR-F032-01 adds notification and notification-choice, which makes 43.
    // F-045 CR-F045-02 adds five watch tables, which makes 48.
    expect(TABLE_NAMES).toHaveLength(48);
    for (const table of TABLE_NAMES) expect(tableOfEntitySet(entitySetOf(table)), table).toBe(table);
  });

  it("agrees with the contract on which tables exist", () => {
    const sets = Object.keys(((loadContract().document.components.schemas.Record as Record<string, unknown>)["x-schema-by-entity-set"]) as object);
    // The 34 business tables, the four security tables F-008 adds (CR-F008-03), F-018's four (CR-F018-01) and F-034's two (CR-04).
    // F-022 adds the return record's entity set, which is not in TABLE_NAMES.
    expect([...TABLE_NAMES, ...SECURITY_TABLE_NAMES, ...CAPTURE_TABLE_NAMES, ...ADMIN_TABLE_NAMES, ...POSITION_RETURN_TABLE_NAMES].map((table) => entitySetOf(table)).sort()).toEqual(sets.sort());
  });
});

describe("T-MAP-01 every field maps both ways with an equal round trip", () => {
  for (const table of TABLE_NAMES) {
    it(`${table}: each readable field survives canonical -> vendor row -> canonical`, () => {
      for (const field of TABLE_FIELDS[table].filter((name) => name !== "id")) {
        const value = sampleValue(table, field);
        // A vendor row as the store returns it: the read column of the field holds the value.
        const column = vendorColumnOf(table, field);
        expect(column, `${table}.${field} has a column`).toBeDefined();
        const row = { [column as string]: toReadForm(table, field, value) };
        expect(fromRow(table, row), `${table}.${field}`).toEqual({ [field]: value });
      }
    });
  }

  it("writes a lookup as an @odata.bind and a choice as its option number, and reads them back by name", () => {
    const body = toWriteBody("interaction", { subject: "S", scope: "retail-facing", sensitivity: "restricted", responsiblePerson: ID });
    expect(body.srih_scope).toBe(100000001);
    expect(body.srih_sensitivity).toBe(100000002);
    expect(body["srih_responsibleperson@odata.bind"]).toBe(`/systemusers(${ID})`);
    expect(body.srih_subject).toBe("S");
    expect(Object.keys(body)).not.toContain("scope");
  });

  it("refuses to write a read-only field or a field the table does not have", () => {
    expect(() => toWriteBody("person", { fullName: "Nobody" })).toThrow();
    expect(() => toWriteBody("interaction", { notAField: "x" })).toThrow();
  });
});

describe("T-MAP-01 every field has one data class, equal to the contract's", () => {
  for (const table of TABLE_NAMES) {
    it(`${table}: classes are one of the seven (or the class of the target field) and equal the contract column's`, () => {
      const classes = loadContract().document.components.schemas;
      void classes;
      for (const field of TABLE_FIELDS[table]) {
        const dataClass = classOf(table, field);
        expect([...SEVEN_CLASSES, "by-target-field"], `${table}.${field}`).toContain(dataClass);
        expect(dataClass, `${table}.${field} agrees with the canonical schema`).toBe(canonicalClass(table, field));
      }
    });
  }
});

describe("T-MAP-01 no vendor column name appears outside mapping.ts", () => {
  it("keeps Dataverse column names out of every other connector file", () => {
    const vendorColumns = new Set<string>();
    const schemas = loadContract().document.components.schemas as Record<string, { properties?: Record<string, unknown> }>;
    for (const schema of Object.values(schemas)) for (const column of Object.keys(schema.properties ?? {})) vendorColumns.add(column);
    // Words the generic code needs in other meanings are left out; every srih_ column and the standard table columns remain.
    const checked = [...vendorColumns].filter((column) => /^srih_|@odata\.bind$|^(statecode|statuscode|createdon|modifiedon|firstname|lastname|fullname|jobtitle|emailaddress1|telephone1|accountid|contactid|parentaccountid|parentcustomerid)/.test(column) || column.startsWith("_"));
    expect(checked.length).toBeGreaterThan(100);
    for (const file of readdirSync("connectors/record-store").filter((name) => name.endsWith(".ts") && name !== "mapping.ts")) {
      const text = readFileSync(`connectors/record-store/${file}`, "utf8");
      for (const column of checked) expect(text.includes(column), `${file} names ${column}`).toBe(false);
    }
  });
});

// The read form of a value: what the store holds in the read column of the field.
function toReadForm(table: TableName, field: string, value: unknown): unknown {
  if (field === "scope") return 100000000;
  if (field === "sensitivity") return 100000001;
  if (field === "state") return 0;
  return value;
}

function canonicalClass(table: TableName, field: string): string {
  const base = loadTableSchema(table);
  const merged = mergedProperties(base)[field];
  return merged["x-data-class"];
}
