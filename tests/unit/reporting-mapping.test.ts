// F-042 T025 (T-MAP-01 for CON-26; FR-009, FR-010, FR-012, SIM-CON-04, CF-03): the one mapping of CON-26. A report row carries a
// commitment or a risk, with the fields of data-model section 3.2 for that table, each with the class, type, format, enum, length,
// range and nullability of F-005's canonical schema (P3), and none of the fields that are never sent.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import type { TableName } from "../../packages/canonical-model/types";
import { MAPPED_FIELDS, mapRecord, NOT_MAPPED_FIELDS, REPORTING_CONTRACT_PATH, REPORT_TABLES } from "../../connectors/reporting-tool/mapping";

type Schema = Record<string, unknown>;
const canonical = (table: string): Record<string, Schema> => mergedProperties(loadTableSchema(table as TableName)) as unknown as Record<string, Schema>;
const contract = (parse(readFileSync(REPORTING_CONTRACT_PATH, "utf8")) as { components: { schemas: Record<string, { properties: Record<string, Schema> }> } }).components.schemas;
const FIELD_SCHEMA = { commitment: "CommitmentFields", risk: "RiskFields" } as const;

// Data-model section 3.2 for the two tables CON-26 carries, typed here from the specification.
const SECTION_3_2 = {
  commitment: { title: "general", dueDate: "general", status: "general", sourceInteraction: "general", responsiblePerson: "general-personal", description: "sensitive", closureNote: "sensitive" },
  risk: { title: "general", category: "general", likelihood: "general", consequence: "general", rating: "general", status: "general", escalated: "general", escalatedOn: "general", responsiblePerson: "general-personal", escalatedTo: "general-personal", description: "sensitive", actions: "sensitive" },
} as const;

// The same recorded difference as CON-24's (implementation-notes.md, open question B): the plan maps `escalatedTo` as a uuid of class
// general-personal, and the canonical field is `elt` or `board`, class general. The test fails if a difference is added or goes away.
const KNOWN_DRIFT: Record<string, string[]> = { "risk.escalatedTo": ["type", "format", "enum", "x-data-class"] };
const COMPARED = ["type", "format", "enum", "maxLength", "minimum", "maximum", "pattern", "x-data-class"] as const;
const table = (name: string) => name as keyof typeof SECTION_3_2;

describe("T-MAP-01 for CON-26: the mapped fields are exactly those of data-model section 3.2", () => {
  it("carries the commitment and the risk, and no other table", () => {
    expect([...REPORT_TABLES]).toEqual(["commitment", "risk"]);
  });
  for (const name of Object.keys(SECTION_3_2)) {
    it(`${name}: the same fields with the same classes`, () => {
      expect(Object.fromEntries(Object.entries(MAPPED_FIELDS[table(name)]))).toEqual(SECTION_3_2[table(name)]);
    });
  }
  it("never maps madeBy or an opinion field", () => {
    for (const name of Object.keys(SECTION_3_2)) for (const never of ["madeBy", "sourceLink", "notes", "stakeholderViews", "sentiment"]) expect(Object.keys(MAPPED_FIELDS[table(name)]), `${name}.${never}`).not.toContain(never);
    expect(NOT_MAPPED_FIELDS.commitment).toContain("madeBy");
  });
});

describe("T-MAP-01 for CON-26: each field equals F-005's canonical schema, or is a recorded difference", () => {
  for (const name of Object.keys(SECTION_3_2)) {
    it(`${name}: the contract, the mapping and the canonical schema agree`, () => {
      const properties = contract[FIELD_SCHEMA[table(name)]].properties;
      const canonicalProperties = canonical(name);
      const differences: Record<string, string[]> = {};
      for (const [field, dataClass] of Object.entries(MAPPED_FIELDS[table(name)])) {
        expect(properties[field], `${name}.${field} in the contract`).toBeDefined();
        expect(properties[field]["x-data-class"], `${name}.${field} class`).toBe(dataClass);
        const differing = COMPARED.filter((key) => JSON.stringify(properties[field][key]) !== JSON.stringify(canonicalProperties[field]?.[key]));
        if (differing.length > 0) differences[`${name}.${field}`] = [...differing];
      }
      expect(differences).toEqual(Object.fromEntries(Object.entries(KNOWN_DRIFT).filter(([key]) => key.startsWith(`${name}.`))));
    });
  }
});

describe("mapRecord", () => {
  const ALL = ["general", "general-personal", "sensitive"];
  const commitment = { table: "commitment", record: { id: "5eed0000-0000-4000-8000-000000000001", scope: "network", sensitivity: "general", title: "Synthetic commitment", status: "open", madeBy: "client", version: "x" } } as const;

  it("gives the row the record store id as rowId, the table, the scope and level, and the mapped fields only", () => {
    const { row } = mapRecord(commitment, ALL);
    expect(row).toEqual({ rowId: commitment.record.id, sourceTable: "commitment", scope: "network", sensitivity: "general", fields: { title: "Synthetic commitment", status: "open" } });
    expect(JSON.stringify(row)).not.toMatch(/madeBy|version/);
  });

  it("drops a field whose class is not approved and names it with its class, never its value", () => {
    const withText = { table: "commitment", record: { ...commitment.record, description: "Synthetic sensitive text" } } as const;
    const { row, dropped } = mapRecord(withText, ["general"]);
    expect(row.fields).toEqual({ title: "Synthetic commitment", status: "open" });
    expect(dropped).toEqual([{ fieldName: "description", dataClass: "sensitive" }]);
  });

  it("sends a stored null rating as null and leaves out any other null", () => {
    const risk = { table: "risk", record: { id: "5eed0000-0000-4000-8000-000000000002", scope: "network", sensitivity: "general", title: "R", rating: null, escalatedOn: null } } as const;
    const { row } = mapRecord(risk, ALL);
    expect(row.fields).toEqual({ title: "R", rating: null });
  });

  it("never sends a restricted, opinion or prohibited class, even when the approved list names it", () => {
    const risk = { table: "risk", record: { id: "5eed0000-0000-4000-8000-000000000003", scope: "network", sensitivity: "general", title: "R", responsiblePerson: "x" } } as const;
    expect(Object.keys(mapRecord(risk, ["general", "restricted", "opinion", "prohibited"]).row.fields)).toEqual(["title"]);
  });
});
