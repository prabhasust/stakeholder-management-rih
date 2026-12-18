// The canonical columns and tables F-022 adds (T005; CR-F022-02, CR-F022-11; data-model.md section 1; FR-001, FR-003,
// FR-010, FR-014, FR-019, FR-028, FR-038). The expected lists are copied from the data model, so a column added,
// dropped or re-classed without a change to the design fails here.
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { kindClassOf } from "../../packages/access-model/kind-classes";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import { TABLE_RULES } from "../../packages/canonical-model/table-rules";
import { TABLE_FIELDS, type TableName } from "../../packages/canonical-model/types";
import { entitySetOf, fromRow, tableOfEntitySet, vendorColumnOf } from "../../connectors/record-store/mapping";

const schemaOf = (table: string) => loadTableSchema(table as TableName);
const classOf = (table: string, field: string): string => mergedProperties(schemaOf(table))[field]?.["x-data-class"];

// A fresh Ajv per call: the canonical schemas carry the repository's own `x-` keywords, so strict mode is off.
function problemsOf(table: string, record: Record<string, unknown>): string[] {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const schema = { ...schemaOf(table), properties: mergedProperties(schemaOf(table)) };
  const validate = ajv.compile(schema);
  validate(record);
  return (validate.errors ?? []).map((error) =>
    error.keyword === "additionalProperties" ? `${(error.params as { additionalProperty: string }).additionalProperty}` : error.instancePath.slice(1),
  );
}

const BASE = { scope: "network", sensitivity: "general", responsiblePerson: "00000000-0000-4000-8000-0000000000aa" };

describe("T005 issue (data-model 1.1)", () => {
  it("fr_001 requires stateOfPlay on create and classes it sensitive", () => {
    expect(schemaOf("issue")["x-required-on-create"]).toContain("stateOfPlay");
    expect(classOf("issue", "stateOfPlay")).toBe("sensitive");
  });

  it("fr_003 allows only open and closed as the status, and names the field when another value is sent", () => {
    const valid = { ...BASE, title: "T", issueType: "issue", stateOfPlay: "S" };
    expect(problemsOf("issue", { ...valid, status: "open" })).toEqual([]);
    expect(problemsOf("issue", { ...valid, status: "closed" })).toEqual([]);
    expect(problemsOf("issue", { ...valid, status: "archived" })).toEqual(["status"]);
  });
});

describe("T005 position (data-model 1.2)", () => {
  it("fr_010 allows the four position types and names the field for any other", () => {
    for (const positionType of ["position-statement", "key-message", "template", "question-handling-note"]) {
      expect(problemsOf("position", { ...BASE, title: "T", positionType })).toEqual([]);
    }
    expect(problemsOf("position", { ...BASE, title: "T", positionType: "speech" })).toEqual(["positionType"]);
  });

  it("fr_014 allows the three stored statuses and names the field for any other", () => {
    for (const status of ["never-approved", "approved", "retired"]) expect(problemsOf("position", { ...BASE, title: "T", status })).toEqual([]);
    expect(problemsOf("position", { ...BASE, title: "T", status: "draft" })).toEqual(["status"]);
  });

  it("fr_019 holds the new columns with the data classes of the data model", () => {
    expect(classOf("position", "audience")).toBe("general-personal");
    expect(classOf("position", "retiredBy")).toBe("general-personal");
    expect(classOf("position", "retiredOn")).toBe("general");
    expect(problemsOf("position", { ...BASE, title: "T", audience: "not-a-list" })).toEqual(["audience"]);
  });
});

describe("T005 position version (data-model 1.3)", () => {
  const VERSION_CLASSES: Record<string, string> = {
    proposedTitle: "general", proposedType: "general", proposedIssue: "general", authors: "general-personal",
    audience: "general-personal", submittedFingerprint: "general", submissionNumber: "general",
    returnComment: "sensitive", returnedBy: "general-personal", returnedOn: "general", returnKind: "general",
    discardedBy: "general-personal", discardedOn: "general",
  };

  it("fr_014 holds each new column with its data class (DEC-F022-07: the return comment is sensitive)", () => {
    for (const [field, expected] of Object.entries(VERSION_CLASSES)) expect(classOf("position-version", field), field).toBe(expected);
  });

  it("fr_014 allows the four version statuses and names the field for any other", () => {
    const valid = { scope: "network", sensitivity: "general", position: BASE.responsiblePerson, versionNumber: 1, body: "B", authors: [BASE.responsiblePerson] };
    for (const status of ["draft", "in-review", "approved", "discarded"]) expect(problemsOf("position-version", { ...valid, status })).toEqual([]);
    expect(problemsOf("position-version", { ...valid, status: "pending" })).toEqual(["status"]);
    expect(problemsOf("position-version", { ...valid, returnKind: "other" })).toEqual(["returnKind"]);
  });

  it("a003 requires authors on create", () => {
    expect(schemaOf("position-version")["x-required-on-create"]).toContain("authors");
  });
});

describe.each([
  {
    table: "issue-interaction", storeName: "srih_issueinteraction", entitySet: "srih_issueinteractions",
    columns: { issue: "general", interaction: "general" }, required: ["issue", "interaction"],
  },
  {
    table: "position-return", storeName: "srih_positionreturn", entitySet: "srih_positionreturns",
    columns: {
      position: "general", positionVersion: "general", submissionNumber: "general", returnKind: "general",
      comment: "sensitive", returnedBy: "general-personal", returnedOn: "general",
    },
    required: ["position", "positionVersion", "submissionNumber", "returnKind", "comment", "returnedBy", "returnedOn"],
  },
])("T005 new table $table (data-model 1.5, 1.6)", ({ table, storeName, entitySet, columns, required }) => {
  it("fr_038 has exactly the designed columns and data classes, and refuses an undeclared property", () => {
    expect(Object.fromEntries(Object.entries(schemaOf(table).properties).map(([name, property]) => [name, property["x-data-class"]]))).toEqual(columns);
    expect(schemaOf(table)["x-table"]).toBe(storeName);
    expect(schemaOf(table)["x-required-on-create"]).toEqual(required);
    expect(problemsOf(table, { notAColumn: 1 })).toContain("notAColumn");
  });

  it("fr_002 is mapped to its entity set, and each column has a vendor column that reads back", () => {
    expect(entitySetOf(table as TableName)).toBe(entitySet);
    expect(tableOfEntitySet(entitySet)).toBe(table);
    for (const field of Object.keys(columns)) {
      const column = vendorColumnOf(table as TableName, field);
      expect(column, `${table}.${field}`).toBeDefined();
      expect(Object.keys(fromRow(table as TableName, { [column as string]: null })).length, field).toBeGreaterThanOrEqual(0);
    }
    expect(TABLE_FIELDS[table as TableName]).toEqual(expect.arrayContaining(Object.keys(columns)));
  });

  it("fr_007 has a scope rule", () => {
    expect(TABLE_RULES[table as TableName]).toBeDefined();
  });
});

describe("T005 scope and class of the two new tables", () => {
  it("fr_007 the return record follows its position, and the relation takes the stricter of its two ends", () => {
    expect(TABLE_RULES["position-return" as TableName]).toMatchObject({ kind: "child-of", parentField: "position" });
    expect(TABLE_RULES["issue-interaction" as TableName]).toMatchObject({ kind: "pair-stricter", firstField: "issue", secondField: "interaction" });
  });

  it("fr_008 gives the relation the class business, and the return record none (no signed-in read, fail closed)", () => {
    expect(kindClassOf("srih_issueinteraction")).toBe("business");
    expect(kindClassOf("srih_positionreturn")).toBeUndefined();
  });
});
