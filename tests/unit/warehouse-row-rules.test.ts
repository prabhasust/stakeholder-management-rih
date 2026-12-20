// F-042 T017 (T-WH-10, T-WH-02; FR-001, FR-012, US1-2; data-model section 3.3): the row rules, one record per rule, in the order
// of the table, first match wins. A refused record is named with its reason and is never mapped. Records here are made by the
// test to show one rule each; the seeded records are checked against the answer key in warehouse-connector-mock.test.ts (P10).
import { describe, expect, it } from "vitest";
import { applyRowRules, type RefusedReason } from "../../connectors/shared/export-row-rules";
import type { ExportableRecord, ExportRowRules } from "../../connectors/shared/wider-backend";

const ALL_TABLES = ["interaction", "commitment", "risk"] as const;
const OPINION = (table: string) => (table === "interaction" ? ["notes", "stakeholderViews", "sentiment"] : []);
const RULES: ExportRowRules = { ringFencedScopes: ["retail-facing"], tablesWithUnreadableOpinion: [] };

let counter = 0;
function record(table: string, fields: Record<string, unknown> = {}): ExportableRecord {
  counter += 1;
  return { table, record: { id: `5eed0000-0000-4000-8000-${String(counter).padStart(12, "0")}`, scope: "network", sensitivity: "general", title: "Synthetic", ...fields } };
}
const reasonOf = (candidate: ExportableRecord, rules: ExportRowRules = RULES, tables: readonly string[] = ALL_TABLES): RefusedReason | undefined =>
  applyRowRules([candidate], rules, { supportedTables: tables, opinionFieldsOf: OPINION }).refused[0]?.reason;

describe("T-WH-10 one record per rule of data-model section 3.3", () => {
  it("no scope is missing_scope, and no level is missing_sensitivity (T-WH-02)", () => {
    expect(reasonOf(record("commitment", { scope: undefined }))).toBe("missing_scope");
    expect(reasonOf(record("commitment", { sensitivity: undefined }))).toBe("missing_sensitivity");
    expect(reasonOf(record("commitment", { scope: "" }))).toBe("missing_scope");
    expect(reasonOf(record("commitment", { sensitivity: null }))).toBe("missing_sensitivity");
  });

  it("a restricted level is restricted_record", () => {
    expect(reasonOf(record("commitment", { sensitivity: "restricted" }))).toBe("restricted_record");
  });

  it("a ring-fenced scope, or a spanning scope with a ring-fenced side, is ring_fenced_scope", () => {
    expect(reasonOf(record("commitment", { scope: "retail-facing" }))).toBe("ring_fenced_scope");
    expect(reasonOf(record("commitment", { scope: "network-and-retail-facing" }))).toBe("ring_fenced_scope");
    expect(reasonOf(record("commitment", { scope: "network-and-retail-facing" }), { ...RULES, ringFencedScopes: ["network"] })).toBe("ring_fenced_scope");
  });

  it("with the ring-fence setting empty a retail-facing record is sent, and a spanning scope is unsupported_scope", () => {
    const open = { ...RULES, ringFencedScopes: [] };
    expect(reasonOf(record("commitment", { scope: "retail-facing" }), open)).toBeUndefined();
    expect(reasonOf(record("commitment", { scope: "network-and-retail-facing" }), open)).toBe("unsupported_scope");
  });

  it("hub-wide is unsupported_scope", () => {
    expect(reasonOf(record("commitment", { scope: "hub-wide" }))).toBe("unsupported_scope");
  });

  it("a table whose opinion columns the requester cannot read is opinion_unreadable", () => {
    expect(reasonOf(record("interaction"), { ...RULES, tablesWithUnreadableOpinion: ["interaction"] })).toBe("opinion_unreadable");
    expect(reasonOf(record("commitment"), { ...RULES, tablesWithUnreadableOpinion: ["interaction"] })).toBeUndefined();
  });

  it("a held opinion value is opinion_value; an empty or null one is not", () => {
    expect(reasonOf(record("interaction", { sentiment: "negative" }))).toBe("opinion_value");
    expect(reasonOf(record("interaction", { notes: "Synthetic note" }))).toBe("opinion_value");
    expect(reasonOf(record("interaction", { stakeholderViews: "Synthetic view" }))).toBe("opinion_value");
    expect(reasonOf(record("interaction", { sentiment: null, notes: "", stakeholderViews: undefined }))).toBeUndefined();
  });

  it("a table the connector does not carry is unsupported_table", () => {
    expect(reasonOf(record("interaction"), RULES, ["commitment", "risk"])).toBe("unsupported_table");
    expect(reasonOf(record("organisation"))).toBe("unsupported_table");
  });
});

describe("the order of the rules: the first match wins", () => {
  it("restricted comes before ring-fenced, which comes before an opinion value", () => {
    expect(reasonOf(record("interaction", { sensitivity: "restricted", scope: "retail-facing", sentiment: "negative" }))).toBe("restricted_record");
    expect(reasonOf(record("interaction", { scope: "retail-facing", sentiment: "negative" }))).toBe("ring_fenced_scope");
  });

  it("an unreadable opinion column comes before a held value, and a missing scope before everything", () => {
    expect(reasonOf(record("interaction", { sentiment: "negative" }), { ...RULES, tablesWithUnreadableOpinion: ["interaction"] })).toBe("opinion_unreadable");
    expect(reasonOf(record("interaction", { scope: undefined, sensitivity: "restricted" }))).toBe("missing_scope");
  });
});

describe("applyRowRules keeps the others, in order, and names each record left out", () => {
  it("returns the kept records and one refused row (id and reason) for each refused one", () => {
    const good = record("commitment");
    const bad = record("commitment", { sensitivity: "restricted" });
    const alsoGood = record("risk");
    const result = applyRowRules([good, bad, alsoGood], RULES, { supportedTables: ALL_TABLES, opinionFieldsOf: OPINION });
    expect(result.kept).toEqual([good, alsoGood]);
    expect(result.refused.map(({ sourceRecordId, reason }) => ({ sourceRecordId, reason }))).toEqual([{ sourceRecordId: bad.record.id, reason: "restricted_record" }]);
  });

  it("for opinion_value also names each opinion field that holds a value, never the value", () => {
    const planted = record("interaction", { sentiment: "negative", notes: "Synthetic note", stakeholderViews: null });
    const [refused] = applyRowRules([planted], RULES, { supportedTables: ALL_TABLES, opinionFieldsOf: OPINION }).refused;
    expect(refused.opinionFieldsHeld).toEqual(["notes", "sentiment"]);
    expect(JSON.stringify(refused)).not.toMatch(/negative|Synthetic note/);
  });
});
