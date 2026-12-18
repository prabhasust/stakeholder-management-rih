// F-027 T009 (T-SEED-07; FR-047, SYN-CHK-16, SIM-DAT-10): each row's real-interface form (vendor keys) and mock-seed form
// hold the same content and the same expected result. The expected result is the answer key's, per fixed viewer.
import { describe, expect, it } from "vitest";
import { columnsOf, ordinaryRows, reportsKey, reportsSeed, tableOf } from "../support/reports-pack-files";

describe("T-SEED-07: the two forms of a row agree", () => {
  it("keys every column of the mock form as \"<Table>[<column>]\" in the real form, with the same value, and nothing else", () => {
    const rows = ordinaryRows(reportsSeed());
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const expected = Object.fromEntries(Object.entries(columnsOf(row)).map(([name, value]) => [`${tableOf(row)}[${name}]`, value]));
      expect(row.realInterfaceForm, row.itemId).toEqual(expected);
    }
  });

  it("has the expected result per fixed viewer in the key: returned when the viewer is a permitted viewer, otherwise not", () => {
    const key = reportsKey();
    const seedRows = new Map(ordinaryRows(reportsSeed()).map((row) => [row.itemId, row]));
    let cases = 0;
    for (const item of key.items.filter((candidate) => seedRows.has(candidate.seedItemId))) {
      const test = item.connectorTests.find((candidate) => candidate.testId === "T-SEED-07")!;
      expect(test, item.seedItemId).toBeDefined();
      for (const [viewerKey, outcome] of Object.entries(test.expectedByViewer)) {
        const permitted = seedRows.get(item.seedItemId)!.permittedViewers.includes(key.viewers[viewerKey]);
        expect(outcome, `${item.seedItemId} ${viewerKey}`).toBe(permitted ? "returned" : "not-returned");
        cases += 1;
      }
    }
    expect(cases).toBeGreaterThan(0);
  });
});
