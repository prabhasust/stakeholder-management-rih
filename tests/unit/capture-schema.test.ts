// The canonical columns F-018 adds and their data classes (TS-24 schema part; FR-019, FR-020, NFR-SEC-D03;
// data-model §2 to §7). The expected lists below are copied from the data model, so a column added, dropped or
// re-classed without a change to the design fails here.
import { describe, expect, it } from "vitest";
import { loadTableSchema, mergedProperties } from "../../packages/canonical-model/schemas";
import { TABLE_RULES } from "../../packages/canonical-model/table-rules";
import type { TableName } from "../../packages/canonical-model/types";

const CAPTURE_ITEM = {
  sourceType: "general", sourceReference: "general", proposedMatches: "general-personal",
  proposedSummaryAndFields: "restricted", status: "general", user: "general-personal",
  interaction: "general", sharedIdentity: "general", noteText: "opinion",
  // F-020 (data-model 2.1): the AI proposal's state and stored proposal, srih_aiproposal in the store.
  aiProposal: "restricted",
  // F-033 CR-F033-03 part A: a OneNote item keeps its page's title and changed time, and nothing of its text.
  sourceTitle: "sensitive", sourceChangedAt: "general",
};

const NEW_TABLES = [
  {
    table: "calendar-opt-in",
    storeName: "srih_calendaroptin",
    columns: { user: "general-personal", decision: "general-personal", decidedAt: "general-personal", recordedBy: "general", decidedUnderAccess: "general-personal" },
    required: ["decision", "decidedAt", "recordedBy", "decidedUnderAccess", "scope", "sensitivity"],
  },
  {
    table: "calendar-read-point",
    storeName: "srih_calendarreadpoint",
    columns: { user: "general-personal", optIn: "general", readUpTo: "general", failedRuns: "general" },
    required: ["optIn", "failedRuns", "scope", "sensitivity"],
  },
  {
    table: "capture-rate",
    storeName: "srih_capturerate",
    columns: { user: "general-personal", captureItem: "general", countedOn: "general-personal", confirmed: "general-personal" },
    required: ["captureItem", "countedOn", "confirmed", "scope", "sensitivity"],
  },
  {
    table: "waiting-attachment",
    storeName: "srih_waitingattachment",
    columns: {
      user: "general-personal", interaction: "general", messageRef: "general", attachmentRef: "general", attachmentName: "sensitive",
      hubDocumentId: "general", pendingFileKeys: "general", attachmentState: "general", attempts: "general",
      countedFailures: "general", nextAttemptAt: "general", delayAlerted: "general", labelAlerted: "general",
    },
    required: ["interaction", "messageRef", "attachmentState", "attempts", "countedFailures", "nextAttemptAt", "delayAlerted", "labelAlerted", "scope", "sensitivity"],
  },
];

const schemaOf = (table: string) => loadTableSchema(table as TableName);
const classesOf = (table: string): Record<string, string> =>
  Object.fromEntries(Object.entries(schemaOf(table).properties).map(([name, property]) => [name, property["x-data-class"]]));
const ownerColumnOf = (table: string) => (schemaOf(table) as unknown as Record<string, unknown>)["x-owner-column"];

describe("TS-24 capture item (data-model §2)", () => {
  it("fr_019 has exactly the designed columns and data classes, and no column for an email body or content", () => {
    expect(classesOf("capture-item")).toEqual(CAPTURE_ITEM);
    expect(Object.keys(mergedProperties(schemaOf("capture-item"))).filter((name) => /body|content|html/i.test(name))).toEqual([]);
  });

  it("nfr_sec_d03 secures the note text as opinion text", () => {
    const noteText = schemaOf("capture-item").properties.noteText;
    expect(noteText).toMatchObject({ "x-data-class": "opinion", "x-secured": true, maxLength: 4000, type: ["string", "null"] });
  });

  it("fr_041 names the user column as the owner", () => {
    expect(ownerColumnOf("capture-item")).toBe("user");
  });
});

describe("TS-24 interaction (data-model §7)", () => {
  it("fr_020 gains a general shared identity that is a SHA-256 in hex, and is not required", () => {
    const interaction = schemaOf("interaction");
    expect(interaction.properties.sharedIdentity).toMatchObject({ "x-data-class": "general", pattern: "^[0-9a-f]{64}$" });
    expect(interaction["x-required-on-create"]).not.toContain("sharedIdentity");
  });
});

describe.each(NEW_TABLES)("TS-24 $table (data-model §3 to §6)", ({ table, storeName, columns, required }) => {
  it("fr_019 has exactly the designed columns and data classes", () => {
    expect(classesOf(table)).toEqual(columns);
    expect(Object.keys(columns).filter((name) => /body|content|html/i.test(name))).toEqual([]);
  });

  it("fr_041 is an owner-only table with its own scope and level, set on create", () => {
    expect(schemaOf(table)).toMatchObject({
      "x-table": storeName, "x-scope-rule": "no-parent", "x-includes": ["common"], "x-required-on-create": required,
    });
    expect(ownerColumnOf(table)).toBe("user");
    expect(TABLE_RULES[table as TableName]).toEqual({ kind: "no-parent" });
  });
});
