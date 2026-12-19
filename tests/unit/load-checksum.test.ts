// The one checksum of a load, used by CON-24, the load gateway and the warehouse mock (DEC-F042-05).
// Covers FR-015, NFR-INT-08; the load reconciliation of T-WH-04 depends on it.
import { describe, expect, it } from "vitest";
import { loadChecksum } from "../../connectors/shared/load-checksum";

const rows = [
  {
    sourceRecordId: "bbbbbbbb-0000-4000-8000-000000000002",
    sourceTable: "commitment",
    loadTime: "2026-12-01T00:00:00Z",
    fields: { title: "Second", dueDate: "2026-12-20" },
  },
  {
    sourceRecordId: "aaaaaaaa-0000-4000-8000-000000000001",
    sourceTable: "commitment",
    loadTime: "2026-12-01T00:00:00Z",
    fields: { title: "First", dueDate: "2026-12-10" },
  },
];

describe("loadChecksum", () => {
  it("is a 64-character lower-case SHA-256 hex string", () => {
    expect(loadChecksum(rows)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("gives the same hash for the same rows in another order", () => {
    expect(loadChecksum([...rows].reverse())).toBe(loadChecksum(rows));
  });

  it("gives the same hash when keys are written in another order, at any depth", () => {
    const reordered = rows.map((row) => ({
      fields: Object.fromEntries(Object.entries(row.fields).reverse()),
      loadTime: row.loadTime,
      sourceTable: row.sourceTable,
      sourceRecordId: row.sourceRecordId,
    }));
    expect(loadChecksum(reordered)).toBe(loadChecksum(rows));
  });

  it("changes when one field value changes", () => {
    const changed = [{ ...rows[0], fields: { ...rows[0].fields, title: "Second, edited" } }, rows[1]];
    expect(loadChecksum(changed)).not.toBe(loadChecksum(rows));
  });

  it("changes when one date changes", () => {
    const changed = [{ ...rows[0], fields: { ...rows[0].fields, dueDate: "2026-12-21" } }, rows[1]];
    expect(loadChecksum(changed)).not.toBe(loadChecksum(rows));
  });

  it("changes when loadTime changes", () => {
    const changed = [{ ...rows[0], loadTime: "2026-12-02T00:00:00Z" }, rows[1]];
    expect(loadChecksum(changed)).not.toBe(loadChecksum(rows));
  });

  it("changes when a row is added or left out", () => {
    expect(loadChecksum([rows[0]])).not.toBe(loadChecksum(rows));
  });

  it("does not change the rows it was given", () => {
    const before = JSON.stringify(rows);
    loadChecksum(rows);
    expect(JSON.stringify(rows)).toBe(before);
  });
});
