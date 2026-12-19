// F-042 T009 (FR-029, SYN-KEY-06, NFR-INT-07; T-KEY-02 second half): `contentChecksum` is the answer key's check that the
// right content was sent. It must not move when the calendar day moves (dates are offsets from T, `loadTime` is left out)
// and it must move when any id, label or content value changes (data-model section 9.2).
import { describe, expect, it } from "vitest";
import { contentChecksum, type ChecksumRow } from "../../data/synthetic/export-checksum";

const DAY_MS = 86_400_000;
const ANCHOR = "2026-12-01T00:00:00.000Z";
const shiftDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * DAY_MS).toISOString();

function rowsAt(anchor: string, loadTime: string): ChecksumRow[] {
  const day = (offset: number) => shiftDays(anchor, offset).slice(0, 10);
  return [
    { sourceRecordId: "5eed0005-0000-4000-8000-000000000002", sourceTable: "commitment", scope: "network", sensitivity: "general", loadTime, fields: { title: "Second", dueDate: day(5), status: "open" } },
    { sourceRecordId: "5eed0005-0000-4000-8000-000000000001", sourceTable: "risk", scope: "network", sensitivity: "general", loadTime, fields: { status: "open", escalatedOn: shiftDays(anchor, -2), title: "First", rating: null } },
  ];
}

describe("T-KEY-02 contentChecksum", () => {
  it("gives a 64-character lower-case hex SHA-256", () => {
    expect(contentChecksum(rowsAt(ANCHOR, "2026-12-01T01:00:00Z"), ANCHOR)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is the same on two different days: every date moves with the anchor, and loadTime is not part of it", () => {
    const today = contentChecksum(rowsAt(ANCHOR, "2026-12-01T01:00:00Z"), ANCHOR);
    const threeDaysLater = shiftDays(ANCHOR, 3);
    expect(contentChecksum(rowsAt(threeDaysLater, "2026-12-04T09:30:00Z"), threeDaysLater)).toBe(today);
  });

  it("does not depend on the order of the rows or of the keys in a row", () => {
    const rows = rowsAt(ANCHOR, "2026-12-01T01:00:00Z");
    expect(contentChecksum([...rows].reverse(), ANCHOR)).toBe(contentChecksum(rows, ANCHOR));
  });

  it.each([
    ["an id", (rows: ChecksumRow[]) => { rows[0].sourceRecordId = "5eed0005-0000-4000-8000-0000000000ff"; }],
    ["a table", (rows: ChecksumRow[]) => { rows[0].sourceTable = "risk"; }],
    ["a scope", (rows: ChecksumRow[]) => { rows[0].scope = "retail-facing"; }],
    ["a sensitivity", (rows: ChecksumRow[]) => { rows[0].sensitivity = "sensitive"; }],
    ["a content value", (rows: ChecksumRow[]) => { rows[0].fields.title = "Second, changed"; }],
    ["a date by one day", (rows: ChecksumRow[]) => { rows[0].fields.dueDate = shiftDays(ANCHOR, 6).slice(0, 10); }],
    ["a missing row", (rows: ChecksumRow[]) => { rows.pop(); }],
  ])("changes when %s changes", (_label, change) => {
    const rows = rowsAt(ANCHOR, "2026-12-01T01:00:00Z");
    const before = contentChecksum(rows, ANCHOR);
    change(rows);
    expect(contentChecksum(rows, ANCHOR)).not.toBe(before);
  });
});
