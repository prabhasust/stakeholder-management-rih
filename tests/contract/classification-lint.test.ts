// Classification lint: one data class per field, the classified free-text fields, the one by-target field
// (T-CLS-01, FR-024, DEC-F005-03, DC standard v2.4.0).
import { describe, expect, it } from "vitest";
import { TABLE_NAMES } from "../../packages/canonical-model/types";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";

const DATA_CLASSES = ["public", "general", "general-personal", "opinion", "sensitive", "restricted", "security"];

describe("T-CLS-01 every canonical field has exactly one data class", () => {
  it.each(TABLE_NAMES)("%s: each field names one approved class", (table) => {
    for (const [field, definition] of Object.entries(mergedProperties(loadTableSchema(table)))) {
      const dataClass = definition["x-data-class"];
      expect(typeof dataClass, `${table}.${field}`).toBe("string");
      expect([...DATA_CLASSES, "by-target-field"], `${table}.${field}`).toContain(dataClass);
    }
  });

  it("never holds the prohibited class", () => {
    for (const table of TABLE_NAMES) {
      for (const definition of Object.values(mergedProperties(loadTableSchema(table)))) {
        expect(definition["x-data-class"]).not.toBe("prohibited");
      }
    }
  });
});

describe("T-CLS-01 the free-text fields classified by the compliance owner (DEC-F005-03)", () => {
  const expected: Array<[(typeof TABLE_NAMES)[number], string, string]> = [
    ["interaction", "summary", "sensitive"],
    ["interaction", "decisions", "sensitive"],
    ["interaction", "outcomes", "sensitive"],
    ["issue", "description", "sensitive"],
    ["commitment", "description", "sensitive"],
    ["commitment", "closureNote", "sensitive"],
    ["risk", "actions", "sensitive"],
    ["briefing-pack", "body", "sensitive"],
    ["capture-item", "proposedSummaryAndFields", "restricted"],
    ["migration-row", "rowData", "restricted"],
    ["knowledge-session", "transcriptLink", "general"],
  ];

  it.each(expected)("%s.%s is %s", (table, field, dataClass) => {
    expect(mergedProperties(loadTableSchema(table))[field]["x-data-class"]).toBe(dataClass);
  });

  it("makes AiSuggestion.suggestedValue the only by-target-field", () => {
    const byTarget: string[] = [];
    for (const table of TABLE_NAMES) {
      for (const [field, definition] of Object.entries(mergedProperties(loadTableSchema(table)))) {
        if (definition["x-data-class"] === "by-target-field") byTarget.push(`${table}.${field}`);
      }
    }
    expect(byTarget).toEqual(["ai-suggestion.suggestedValue"]);
  });

  it("marks every opinion field as a secured column", () => {
    for (const table of TABLE_NAMES) {
      for (const [field, definition] of Object.entries(mergedProperties(loadTableSchema(table)))) {
        if (definition["x-data-class"] === "opinion") expect(definition["x-secured"], `${table}.${field}`).toBe(true);
      }
    }
  });
});
