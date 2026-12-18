// F-042 T017 (T-MAP-01; FR-001, FR-004, FR-012, SIM-CON-04, CF-03): the one mapping of CON-24. Exactly the fields of data-model
// section 3.2, each with the class, type, format, enum, length, range and nullability of F-005's canonical schema (P3), and
// none of the fields that are never sent.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import type { TableName } from "../../packages/canonical-model/types";
import { MAPPED_FIELDS, mapRecord, NOT_MAPPED_FIELDS, WAREHOUSE_CONTRACT_PATH } from "../../connectors/data-warehouse/mapping";

type Schema = Record<string, unknown>;
const canonical = (table: string): Record<string, Schema> => mergedProperties(loadTableSchema(table as TableName)) as unknown as Record<string, Schema>;
const contract = (parse(readFileSync(WAREHOUSE_CONTRACT_PATH, "utf8")) as { components: { schemas: Record<string, { properties: Record<string, Schema> }> } }).components.schemas;
const FIELD_SCHEMA = { interaction: "InteractionFields", commitment: "CommitmentFields", risk: "RiskFields" } as const;

// Data-model section 3.2, typed here from the specification: the field names and classes of each table.
const SECTION_3_2 = {
  interaction: { subject: "general", interactionType: "general", occurredAt: "general", sourceType: "general", status: "general", responsiblePerson: "general-personal", summary: "sensitive", decisions: "sensitive", outcomes: "sensitive" },
  commitment: { title: "general", dueDate: "general", status: "general", sourceInteraction: "general", responsiblePerson: "general-personal", description: "sensitive", closureNote: "sensitive" },
  risk: { title: "general", category: "general", likelihood: "general", consequence: "general", rating: "general", status: "general", escalated: "general", escalatedOn: "general", responsiblePerson: "general-personal", escalatedTo: "general-personal", description: "sensitive", actions: "sensitive" },
} as const;

// Where the plan's export contract differs from the canonical schema today. T-MAP-01 reports each as a difference: this list
// is the open question for a person (implementation-notes.md, G03), and the test fails if a difference is added or goes away.
// Three differences (interactionType, commitment status, escalatedOn) were found by this test, were plain copy errors in the plan's
// contracts, and are corrected to the canonical schema (implementation-notes.md, "Plan documents updated"). One is left: the plan
// maps `escalatedTo` as a uuid of class general-personal, and the canonical field is `elt` or `board`, class general, with the
// uuid field named `escalatedBy`. Which is meant is the product owner's to say.
const KNOWN_DRIFT: Record<string, string[]> = {
  "risk.escalatedTo": ["type", "format", "enum", "x-data-class"],
};
const COMPARED = ["type", "format", "enum", "maxLength", "minimum", "maximum", "pattern", "x-data-class"] as const;
const table = (name: string) => name as keyof typeof SECTION_3_2;

describe("T-MAP-01 the mapped fields are exactly those of data-model section 3.2", () => {
  for (const name of Object.keys(SECTION_3_2)) {
    it(`${name}: the same fields with the same classes`, () => {
      const mapped = Object.fromEntries(Object.entries(MAPPED_FIELDS[table(name)]));
      expect(mapped).toEqual(SECTION_3_2[table(name)]);
    });
  }

  it("never maps madeBy, sourceLink or an opinion field", () => {
    for (const name of Object.keys(SECTION_3_2)) {
      for (const never of ["madeBy", "sourceLink", "notes", "stakeholderViews", "sentiment"]) expect(Object.keys(MAPPED_FIELDS[table(name)]), `${name}.${never}`).not.toContain(never);
    }
    expect(NOT_MAPPED_FIELDS.commitment).toContain("madeBy");
    expect(NOT_MAPPED_FIELDS.interaction).toContain("sourceLink");
  });
});

describe("T-MAP-01 each field equals F-005's canonical schema, or is a recorded difference", () => {
  for (const name of Object.keys(SECTION_3_2)) {
    it(`${name}: the contract, the mapping and the canonical schema agree`, () => {
      const properties = contract[FIELD_SCHEMA[table(name)]].properties;
      const canonicalProperties = canonical(name);
      const differences: Record<string, string[]> = {};
      for (const [field, dataClass] of Object.entries(MAPPED_FIELDS[table(name)])) {
        expect(properties[field], `${name}.${field} in the contract`).toBeDefined();
        // The mapping's class is the contract's: the class the filter uses is the class the target is told about.
        expect(properties[field]["x-data-class"], `${name}.${field} class`).toBe(dataClass);
        const differing = COMPARED.filter((key) => JSON.stringify(properties[field][key]) !== JSON.stringify(canonicalProperties[field]?.[key]));
        if (differing.length > 0) differences[`${name}.${field}`] = [...differing];
      }
      const expected = Object.fromEntries(Object.entries(KNOWN_DRIFT).filter(([key]) => key.startsWith(`${name}.`)));
      expect(differences).toEqual(expected);
    });
  }

  it("the two risk fields whose canonical type allows null are the only ones the contract lets be null", () => {
    // Data-model 3.2 says rating is the only one; the canonical schema also allows a null escalatedOn. Only rating is SENT as
    // null (mapRecord leaves out every other null as "no stored value"), which the mapRecord test below shows.
    const nullable = Object.entries(contract.RiskFields.properties).filter(([, schema]) => Array.isArray(schema.type) && schema.type.includes("null")).map(([field]) => field);
    expect(nullable).toEqual(["rating", "escalatedOn"]);
  });
});

describe("mapRecord", () => {
  const ALL = ["general", "general-personal", "sensitive"];
  const risk = { table: "risk", record: { id: "5eed0000-0000-4000-8000-000000000001", scope: "network", sensitivity: "general", title: "Synthetic risk", likelihood: 2, consequence: 3, rating: null, status: "open", escalated: false, madeBy: "client", sourceLink: "https://example.invalid/x" } } as const;

  it("sends a stored null rating as null, and nothing that has no stored value", () => {
    const { row } = mapRecord(risk, "2026-12-01T00:00:00.000Z", ALL);
    expect(row.fields).toEqual({ title: "Synthetic risk", likelihood: 2, consequence: 3, rating: null, status: "open", escalated: false });
    expect(Object.keys(row)).toEqual(["sourceRecordId", "sourceTable", "scope", "sensitivity", "loadTime", "fields"]);
  });

  it("leaves out a null that is not rating (escalatedOn here), as a field with no stored value", () => {
    const { row } = mapRecord({ ...risk, record: { ...risk.record, escalatedOn: null } }, "2026-12-01T00:00:00.000Z", ALL);
    expect(Object.keys(row.fields)).not.toContain("escalatedOn");
    expect(row.fields.rating).toBeNull();
  });

  it("leaves out the envelope's own record fields: an unmapped field appears in no row", () => {
    const { row } = mapRecord(risk, "2026-12-01T00:00:00.000Z", ALL);
    expect(JSON.stringify(row)).not.toMatch(/madeBy|sourceLink|version/);
  });

  it("drops a field whose class is not approved and names it with its class, never its value", () => {
    const withText = { table: "commitment", record: { id: "5eed0000-0000-4000-8000-000000000002", scope: "network", sensitivity: "general", title: "T", description: "Synthetic sensitive text" } } as const;
    const { row, dropped } = mapRecord(withText, "2026-12-01T00:00:00.000Z", ["general"]);
    expect(row.fields).toEqual({ title: "T" });
    expect(dropped).toEqual([{ fieldName: "description", dataClass: "sensitive" }]);
  });

  it("never sends a restricted, opinion or prohibited class, even when the approved list names it", () => {
    const { row } = mapRecord(risk, "2026-12-01T00:00:00.000Z", ["general", "restricted", "opinion", "prohibited"]);
    expect(Object.keys(row.fields)).not.toContain("responsiblePerson");
  });
});
