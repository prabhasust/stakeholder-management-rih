// Canonical model: types and schemas agree (FR-013, FR-015, FR-023, FR-024, DEC-F005-08).
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { SECURITY_TABLE_NAMES, TABLE_FIELDS, TABLE_NAMES } from "../../packages/canonical-model/types";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";

const validUuid = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b11";

function validatorFor(table: (typeof TABLE_NAMES)[number]) {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const schema = loadTableSchema(table);
  return ajv.compile({ ...schema, properties: mergedProperties(schema) });
}

describe("T-CM-01 canonical types and schemas list the same fields", () => {
  it("holds the 25 tables of FS section 5.2, F-023's three that hang from a risk (CR-F023-01), F-021's one that hangs from a commitment (CR-F021-01), F-024's two that hang from a document (CR-F024-01), F-027's saved views (CR-F027-01), F-033's one that hangs from a session (CR-F033-01 D) F-035's four (CR-F035-01 A) and F-034's two reference tables (CR-03)", () => {
    // 37 since F-035 CR-F035-01 A: activity, follow, mention and noted-mark are four more tables; 39 since F-034 CR-03 (interaction types, rating values).
    // F-022 CR-F022-11 adds the issue-interaction relation (the return record is kept out of this list).
    // F-031 (data-model section 4) adds the digest choice table, which makes 41.
    // F-032 CR-F032-01: notification and notification-choice are two more tables, which makes 43.
    // F-045 CR-F045-02 adds the five watch tables, which makes 48.
    expect(TABLE_NAMES).toHaveLength(48);
  });

  it.each(TABLE_NAMES)("%s: the schema fields equal the type's field list", (table) => {
    const schemaFields = Object.keys(mergedProperties(loadTableSchema(table))).sort();
    expect(schemaFields).toEqual([...TABLE_FIELDS[table]].sort());
  });

  it.each(TABLE_NAMES)("%s: every required-on-create field is a field of the table", (table) => {
    const schema = loadTableSchema(table);
    for (const field of schema["x-required-on-create"]) {
      expect(TABLE_FIELDS[table]).toContain(field);
    }
  });

  it("gives every custom table the srih_ prefix; only account and contact are standard tables", () => {
    const standardTables = ["account", "contact"];
    for (const table of TABLE_NAMES) {
      const dataverseTable = loadTableSchema(table)["x-table"];
      if (!standardTables.includes(dataverseTable)) expect(dataverseTable).toMatch(/^srih_[a-z]+$/);
    }
  });
});

describe("T-CM-01 F-008's four security tables (CR-F008-03) list the same fields in type and schema", () => {
  it("adds four tables beside the 25 of FS section 5.2", () => {
    expect(SECURITY_TABLE_NAMES).toHaveLength(4);
  });

  it.each(SECURITY_TABLE_NAMES)("%s: the schema fields equal the type's field list and every field is class security", (table) => {
    const properties = mergedProperties(loadTableSchema(table));
    expect(Object.keys(properties).sort()).toEqual([...TABLE_FIELDS[table]].sort());
    const own = loadTableSchema(table).properties;
    for (const property of Object.values(own)) expect(property["x-data-class"]).toBe("security");
  });
});

describe("ADR-002 a document's pointer carries its drive (F-007, CR-F007-01)", () => {
  const validDocument = { title: "Synthetic briefing", url: "https://simulated.invalid/doc", scope: "network", sensitivity: "general", responsiblePerson: validUuid };

  it("accepts a document with and without the optional driveId", () => {
    expect(validatorFor("document")(validDocument)).toBe(true);
    expect(validatorFor("document")({ ...validDocument, driveId: "drive-network", driveItemId: "sim-DOC-001" })).toBe(true);
  });

  it("lists driveId in the type's field list, class general, and does not require it", () => {
    expect(TABLE_FIELDS.document).toContain("driveId");
    const property = mergedProperties(loadTableSchema("document")).driveId;
    expect(property).toMatchObject({ type: "string", maxLength: 200, "x-data-class": "general" });
    expect(loadTableSchema("document")["x-required-on-create"]).not.toContain("driveId");
  });

  it("refuses a driveId longer than 200 characters", () => {
    expect(validatorFor("document")({ ...validDocument, driveId: "d".repeat(201) })).toBe(false);
  });
});

describe("T-CM-01 a person has no role and holds no prohibited data (FR-015, FR-023)", () => {
  const validPerson = { familyName: "Synthetic", personType: "external", scope: "network", sensitivity: "general", responsiblePerson: validUuid };

  it("accepts a valid person", () => {
    expect(validatorFor("person")(validPerson)).toBe(true);
  });

  it("has no role field in its schema or its field list", () => {
    expect(TABLE_FIELDS.person).not.toContain("role");
    expect(Object.keys(mergedProperties(loadTableSchema("person")))).not.toContain("role");
  });

  it.each(["role", "governmentid", "birthdate", "mobilephone"])("refuses an undeclared %s property", (property) => {
    expect(validatorFor("person")({ ...validPerson, [property]: "x" })).toBe(false);
  });
});
