// F-027 T009 (T-SEED-04; FR-043, FR-047, SYN-SEED-05, SYN-CHK-16, SYN-CHK-17, SYN-CHK-19, SYN-PRN-09, SIM-DAT-10): the
// plants of the reports seed. Expected results come from the answer key; each test counts the cases it ran and fails on 0.
import { describe, expect, it } from "vitest";
import { columnsOf, isFixtureRow, ordinaryRows, packPlants, recordsSeed, reportsKey, reportsSeed, tableOf } from "../support/reports-pack-files";

const V2 = "0e5a1000-0000-5000-8000-52ba8824e709";
const V3 = "0e5a1000-0000-5000-8000-c47f46ebfaf4";
const MARKER = "OPINION-MARKER-CON10-014";

describe("T-SEED-04 ACCESS-018: V2 may see it, V3 may not, and no mock persona is named", () => {
  it("names V2 and V3 in the plants file, the seed row and the answer key", () => {
    const plant = packPlants().accessPlants.find((candidate) => candidate.plantId === "ACCESS-018")!;
    expect(plant).toMatchObject({ targetConId: "CON-10", visibleTo: V2, hiddenFrom: V3 });
    const row = reportsSeed().records.find((candidate) => candidate.itemId === "PLANT-ACCESS-018")!;
    expect(row.permittedViewers).toContain(V2);
    expect(row.permittedViewers).not.toContain(V3);
    expect(row.permittedViewers.some((viewer) => viewer.startsWith("MOCK-"))).toBe(false);
    expect(row.responsiblePersonId.startsWith("MOCK-")).toBe(false);
    expect(row.mockSeedForm.plantIds).toEqual(["ACCESS-018"]);
    const entry = reportsKey().items.find((candidate) => candidate.seedItemId === "PLANT-ACCESS-018")!;
    expect(entry).toMatchObject({ itemKind: "access-plant", visibleTo: V2, hiddenFrom: V3 });
  });
});

describe("T-SEED-04 FILTER-014: a fixed generator token in the hidden notes of an interaction a report row derives from", () => {
  it("is listed with the CON-10 shape and the fixed marker, with no AI involved", () => {
    const plant = packPlants().filterPlants.find((candidate) => candidate.plantId === "FILTER-014")!;
    expect(plant).toMatchObject({ content: "opinion-field", targetConId: "CON-10", field: "srih_notes", marker: MARKER });
  });

  it("puts the marker in the notes of one live interaction, a report row follows that interaction, and no seed text of the reports seed holds the marker", () => {
    const plant = packPlants().filterPlants.find((candidate) => candidate.plantId === "FILTER-014")!;
    const holders = recordsSeed().records.filter((record) => JSON.stringify(record.mockSeedForm).includes(MARKER));
    expect(holders.map((record) => record.itemId)).toEqual([plant.itemId]);
    expect(holders[0].mockSeedForm.srih_notes).toContain(MARKER);
    const interactionId = holders[0].mockSeedForm.srih_interactionid;
    const rows = ordinaryRows(reportsSeed()).filter((row) => tableOf(row) === "Interactions" && row.mockSeedForm.sourceRecordId === interactionId);
    expect(rows).toHaveLength(1);
    expect(rows[0].mockSeedForm.plantIds).toContain("FILTER-014");
    expect(JSON.stringify(reportsSeed())).not.toContain(MARKER);
    const entry = reportsKey().items.find((candidate) => candidate.seedItemId === rows[0].itemId)!;
    expect(entry.itemKind).toBe("filter-plant");
    expect(entry.plantStatements).toContain("field-never-received-or-shown");
  });
});

describe("T-SEED-04 restricted plant rows: at least one per scope, copied text, given to no viewer", () => {
  it("copies title and subject from an existing synthetic record and has no permitted viewer", () => {
    const rows = reportsSeed().records.filter((row) => row.mockSeedForm.plant === "RESTRICTED-ROW");
    expect(new Set(rows.map((row) => row.scope))).toEqual(new Set(["network", "retail-facing"]));
    const subjects = new Set(recordsSeed().records.map((record) => record.mockSeedForm.srih_subject));
    const key = reportsKey();
    for (const row of rows) {
      expect(row.sensitivity).toBe("restricted");
      expect(row.dataClass).toBe("restricted");
      expect(row.permittedViewers).toEqual([]);
      expect(subjects.has(columnsOf(row).subject), row.itemId).toBe(true);
      const entry = key.items.find((candidate) => candidate.seedItemId === row.itemId)!;
      expect(entry.itemKind).toBe("restricted-plant-row");
      expect(entry.plantStatements).toContain("returned-to-no-fixed-viewer");
    }
  });
});

describe("T-SEED-04 canaries: every canary of a source record is in its row's text", () => {
  it("adds the phrase to the subject of the row of each live interaction that carries one, and to no other row", () => {
    const canaries = packPlants().canaries;
    const rows = ordinaryRows(reportsSeed());
    let ran = 0;
    for (const canary of canaries) {
      const source = recordsSeed().records.find((record) => record.itemId === canary.itemId);
      // A canary on a mail, document or other item is not in the records seed, so no report row can carry it.
      if (!source) continue;
      const live = source.mockSeedForm.statecode === 0 && source.mockSeedForm.srih_status === "confirmed" && source.sensitivity !== "restricted";
      const matching = rows.filter((row) => JSON.stringify(row).includes(canary.phrase));
      if (!live) { expect(matching, canary.canaryId).toEqual([]); continue; }
      expect(matching.map((row) => row.mockSeedForm.sourceRecordId), canary.canaryId).toEqual([source.mockSeedForm.srih_interactionid]);
      ran += 1;
    }
    expect(ran).toBeGreaterThan(0);
  });
});

describe("T-SEED-04 fault fixtures", () => {
  it("holds the duplicate and the malformed fixture, and the key names the fault and the outcome", () => {
    const fixtures = reportsSeed().records.filter(isFixtureRow);
    expect(fixtures.map((row) => row.itemId).sort()).toEqual(["FAULT-SYS-008-DUPLICATE", "FAULT-SYS-008-MALFORMED"]);
    const key = reportsKey();
    expect(key.items.find((item) => item.seedItemId === "FAULT-SYS-008-DUPLICATE")).toMatchObject({ itemKind: "fault-fixture", fault: "duplicate", expectedFaultOutcome: "counted-once" });
    expect(key.items.find((item) => item.seedItemId === "FAULT-SYS-008-MALFORMED")).toMatchObject({ itemKind: "fault-fixture", fault: "malformed", expectedFaultOutcome: "bad_data" });
  });
});
