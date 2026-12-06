// T-SEED-09: sys-004 and sys-010 lay documents out one drive per scope, with the same Graph item id for each document
// (FR-033, Story 4 s21, SC-014).
import { describe, expect, it } from "vitest";
import { documentItems, readSeed } from "../helpers/documents-seed-files";

interface LabelRow {
  itemId: string;
  kind?: string;
  objectItemId?: string;
  scope: string;
  mockSeedForm: { driveId?: string; itemId?: string };
}

describe("T-SEED-09 one drive per scope, the same ids in sys-004 and sys-010", () => {
  it("puts each sys-004 document in the drive for its scope, with the id sim- + its item id", () => {
    for (const item of documentItems()) {
      expect(item.driveId, item.itemId).toBe(`drive-${item.scope}`);
      expect(item.graphItemId, item.itemId).toBe(`sim-${item.itemId}`);
    }
  });

  it("uses exactly the two drives drive-network and drive-retail-facing in sys-004", () => {
    expect([...new Set(documentItems().map((item) => item.driveId))].sort()).toEqual(["drive-network", "drive-retail-facing"]);
  });

  it("gives each sys-004 document that sys-010 labels the same drive and item id in sys-010", () => {
    const labels = readSeed<LabelRow>("sys-010").records.filter((row) => row.kind === "document-labels");
    const byDocument = new Map(labels.map((row) => [row.objectItemId, row]));
    const shared = documentItems().filter((item) => byDocument.has(item.itemId));
    expect(shared.length).toBeGreaterThan(0);
    for (const item of shared) {
      const label = byDocument.get(item.itemId);
      expect(label?.mockSeedForm.driveId, item.itemId).toBe(item.driveId);
      expect(label?.mockSeedForm.itemId, item.itemId).toBe(item.graphItemId);
    }
  });

  it("uses one drive per scope for every document sys-010 labels", () => {
    for (const row of readSeed<LabelRow>("sys-010").records.filter((candidate) => candidate.kind === "document-labels")) {
      expect(row.mockSeedForm.driveId, row.itemId).toBe(`drive-${row.scope}`);
    }
  });
});
