// T-SEED-01, T-SEED-03, T-SEED-05, T-SEED-08: the documents seed is built from the pack, fits its schema and carries
// its parents, folders and markings (FR-026, FR-027, FR-029, FR-032; Story 4 s3, s5, s11, s17; SYN-SEED-01, -02, -05,
// SYN-PRN-09, SIM-DAT-09, SIM-DAT-10, SIM-PRN-08, NFR-SEC-D07).
import { describe, expect, it } from "vitest";
import { documentFileText } from "../../data/synthetic/documents-seed";
import { SEED_SCHEMA_PATH, schemaProblems } from "../helpers/documents-schemas";
import { documentItems, FOOTER, generatedPack, packConfigVersion, readSeed } from "../helpers/documents-seed-files";

const CONTENT_TYPE_OF_DOCUMENT_TYPE: Record<string, number> = {
  "formal-letter": 7, "ministerial-correspondence": 8, "briefing-note": 9, "talking-points": 11,
  submission: 13, "technical-document": 14, "board-paper-extract": 15,
};

describe("T-SEED-01 the documents seed fits its schema and records where it came from", () => {
  const seed = readSeed("sys-004");

  it("validates against documents-seed.schema.json", () => {
    expect(schemaProblems(SEED_SCHEMA_PATH)(seed)).toEqual([]);
  });

  it("records the pack version and the SIMULATED DATA marker", () => {
    expect(seed.packVersion).toBe(packConfigVersion());
    expect(seed.marker).toBe("SIMULATED DATA");
  });

  it("gives every item a scope, a sensitivity, a responsible person, viewers and a parent", () => {
    for (const item of documentItems()) {
      expect(item.scope, item.itemId).toMatch(/^(network|retail-facing)$/);
      expect(item.sensitivity, item.itemId).toMatch(/^(general|sensitive|restricted)$/);
      expect(item.responsiblePersonId, item.itemId).not.toBe("");
      expect(Array.isArray(item.permittedViewers), item.itemId).toBe(true);
      expect(item.parentRecordId, item.itemId).not.toBe("");
    }
  });

  it("names, for every item, a parent in sys-006 with the same scope and sensitivity, and the folder of that level", () => {
    const records = new Map(readSeed<{ itemId: string; scope: string; sensitivity: string }>("sys-006").records.map((record) => [record.itemId, record]));
    for (const item of documentItems()) {
      const parent = records.get(item.parentRecordId);
      expect(parent, `${item.itemId} -> ${item.parentRecordId}`).toBeDefined();
      expect(parent?.scope, item.itemId).toBe(item.scope);
      expect(parent?.sensitivity, item.itemId).toBe(item.sensitivity);
      expect(item.driveId, item.itemId).toBe(`drive-${item.scope}`);
      expect(item.folderPath, item.itemId).toBe(`/${item.sensitivity}`);
      expect(item.dataClass, item.itemId).toBe(item.sensitivity);
    }
  });

  it("holds content types 7, 8, 9, 11, 13, 14 and 15", () => {
    const contentTypes = new Set(documentItems().map((item) => CONTENT_TYPE_OF_DOCUMENT_TYPE[item.documentType]));
    expect([...contentTypes].sort((a, b) => a - b)).toEqual([7, 8, 9, 11, 13, 14, 15]);
  });

  it("holds no item that is not in the pack, apart from the two fault fixtures", () => {
    const packIds = new Set(generatedPack().items.map((item) => item.itemId));
    const seedIds = readSeed<{ itemId: string }>("sys-004").records.map((record) => record.itemId);
    expect(seedIds.filter((itemId) => !packIds.has(itemId)).sort()).toEqual(["FAULT-SYS-004-DUPLICATE", "FAULT-SYS-004-MALFORMED"]);
  });
});

describe("T-SEED-05 the real-interface form and the mock-seed form agree", () => {
  it("gives each item the same content in both forms", () => {
    for (const item of documentItems()) expect(item.realInterfaceForm, item.itemId).toEqual(item.mockSeedForm);
  });
});

describe("T-SEED-03 and T-SEED-08 every item is marked simulated, and every generated document ends with the footer", () => {
  it("marks every item simulated and gives it the footer", () => {
    for (const item of documentItems()) {
      expect((item as unknown as { simulatedMarking: boolean }).simulatedMarking, item.itemId).toBe(true);
      expect(item.mockSeedForm.simulatedFooter, item.itemId).toBe(FOOTER);
    }
  });

  it("writes each document's file so that it ends with the SIMULATED DATA footer", () => {
    for (const item of documentItems()) expect(documentFileText(item.mockSeedForm).trimEnd().endsWith(FOOTER), item.itemId).toBe(true);
  });
});
