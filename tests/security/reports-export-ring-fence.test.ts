// F-027 T072 (T-RF-01 for the files; FR-010, FR-011, NFR-RF-01): every record behind a figure in an export or board pack
// is one the viewer may open, and no word of a record they may not open is in any part of the file. The answer key is the
// only source of verdicts.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { brokenWords } from "../helpers/reports-broken-export-content";
import { exportsOf, foundIn, mayExport, SWEEP_CASES, wordsOnlyOf, type ExportedFile } from "../helpers/reports-export-sweep";
import { BUSINESS_VIEWERS, startReportsSystem, type ReportsSystem } from "../helpers/reports-system";
import { rowVerdicts } from "../support/reports-key-records";

vi.mock("../../services/bff/src/reports/export-content", async (importOriginal) =>
  (await import("../helpers/reports-broken-export-content.js")).breakableExportContent(await importOriginal()));

const verdicts = rowVerdicts();
let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** The ids the access log says the file counts. */
function countedIds(file: ExportedFile): string[] {
  const parts = hub.system.records.accessLogRows().filter((row) => row.srih_requestid === file.requestId);
  return parts.flatMap((part) => String(part.srih_recordids ?? "").match(/[0-9a-f-]{36}/g) ?? []);
}

/** What is wrong with a file: a counted record the key does not give the viewer, or a word of a record they may not open. */
function outsideTheFence(file: ExportedFile, hiddenWords: readonly string[]): string[] {
  const notReturned = countedIds(file).filter((id) => verdicts.get(id)?.[file.viewer] !== "returned");
  return [...notReturned, ...foundIn(file, hiddenWords)].map((found) => `${file.name}: ${found}`);
}

// A restricted record is in no report, even of a viewer who may open it, so V4 and V6 have hidden words too.
const hiddenWordsFrom = (viewer: (typeof BUSINESS_VIEWERS)[number]) =>
  wordsOnlyOf((record) => record.sensitivity === "restricted" || verdicts.get(record.id)?.[viewer] === "not-returned");

describe("T-RF-01 every record behind a file is one the viewer may open", () => {
  it.each(BUSINESS_VIEWERS)("%s", async (viewer) => {
    const hiddenWords = hiddenWordsFrom(viewer);
    const sweep = await exportsOf(hub, viewer);

    expect(hiddenWords.length).toBeGreaterThan(0);
    if (!mayExport(viewer)) {
      expect(sweep.files).toEqual([]);
      expect(sweep.refused).toBeGreaterThan(0);
      return;
    }
    expect(sweep.refused).toBe(0);
    expect(new Set(sweep.files.map((file) => file.caseId)).size).toBe(SWEEP_CASES.length);
    expect(sweep.files.flatMap(countedIds).length).toBeGreaterThan(0);
    expect(sweep.files.flatMap((file) => outsideTheFence(file, hiddenWords))).toEqual([]);
  }, 300_000);

  // The sweep seen to fail: the broken copy puts a record the viewer may not open into the file.
  it("finds a hidden record added to the file", async () => {
    const hiddenWords = hiddenWordsFrom("V1-NET-ENG-GEN");
    brokenWords.push(hiddenWords[0]);
    try {
      const sweep = await exportsOf(hub, "V1-NET-ENG-GEN", SWEEP_CASES.slice(-1));
      expect(sweep.files.length).toBe(3);
      for (const file of sweep.files) expect(outsideTheFence(file, hiddenWords), file.name).toEqual([`${file.name}: ${hiddenWords[0]}`]);
    } finally {
      brokenWords.length = 0;
    }
  }, 120_000);
});
