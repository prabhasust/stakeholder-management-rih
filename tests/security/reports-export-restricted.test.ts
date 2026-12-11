// F-027 T072 (T-RF-02 for the files; FR-012, FR-014, FR-049): no export or board pack holds anything of a restricted
// record, each says that restricted records are left out, and how many were left out goes to the access log only, never
// into a file or its headers.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { brokenWords } from "../helpers/reports-broken-export-content";
import { exportsOf,foundIn, mayExport, SWEEP_CASES, wordsOnlyOf, type ExportedFile } from "../helpers/reports-export-sweep";
import { BUSINESS_VIEWERS, keyFigures, startReportsSystem, type ReportsSystem } from "../helpers/reports-system";
import { columnsOf, reportsSeed } from "../support/reports-pack-files";

vi.mock("../../services/bff/src/reports/export-content", async (importOriginal) =>
  (await import("../helpers/reports-broken-export-content.js")).breakableExportContent(await importOriginal()));

const NOTE = "Restricted records are not included in reports";
const LEFT_OUT_WORDS = ["leftOut", "left out", "left-out"];

/** The text columns of the restricted plant rows that no other row of the reporting service holds. */
function plantRowWords(): string[] {
  const rows = reportsSeed().records;
  const textOf = (planted: boolean) => rows.filter((row) => (row.mockSeedForm.plant === "RESTRICTED-ROW") === planted)
    .flatMap((row) => Object.values(columnsOf(row) ?? {}))
    .filter((value): value is string => typeof value === "string" && value.length > 10);
  const ordinary = new Set(textOf(false));
  return textOf(true).filter((value) => !ordinary.has(value));
}

const restrictedWords = [...wordsOnlyOf((record) => record.sensitivity === "restricted"), ...plantRowWords()];

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

/** `leftOut` of the entry the file's request wrote. */
function leftOutLogged(file: ExportedFile): number {
  const entry = hub.system.records.accessLogRows().find((row) => row.srih_requestid === file.requestId);
  const logged = /(?:^|;)leftOut=(\d+)/.exec(String(entry?.srih_detail));
  if (!logged) throw new Error(`No access-log entry with leftOut for ${file.name}.`);
  return Number(logged[1]);
}

/** What is wrong with a file: restricted words, the sentence missing, or the left-out count mentioned. */
function restrictedProblems(file: ExportedFile): string[] {
  const found = [...foundIn(file, [...restrictedWords, ...LEFT_OUT_WORDS]), ...LEFT_OUT_WORDS.filter((word) => file.headers.includes(word))];
  const missing = file.text.includes(NOTE) ? [] : ["the restricted sentence is missing"];
  return [...found, ...missing].map((problem) => `${file.name}: ${problem}`);
}

describe("T-RF-02 restricted records are in no file", () => {
  it.each(BUSINESS_VIEWERS)("%s", async (viewer) => {
    const sweep = await exportsOf(hub, viewer);

    expect(restrictedWords.length).toBeGreaterThan(0);
    if (!mayExport(viewer)) {
      expect(sweep.files).toEqual([]);
      return;
    }
    expect(sweep.files.flatMap(restrictedProblems)).toEqual([]);
    // The number left out is the key's, in the log. The widest period is not a case of the key.
    const keyed = sweep.files.filter((file) => file.caseId !== "widest");
    expect(keyed.length).toBeGreaterThan(0);
    const wrong = keyed.filter((file) => leftOutLogged(file) !== keyFigures(file.view, viewer, file.caseId).leftOut);
    expect(wrong.map((file) => `${file.name}: ${leftOutLogged(file)}`)).toEqual([]);
  }, 600_000);

  // The sweep seen to fail: the broken copy puts a restricted row into the file.
  it("finds a restricted row added to the file", async () => {
    brokenWords.push(restrictedWords[0], "leftOut");
    try {
      const sweep = await exportsOf(hub, "V1-NET-ENG-GEN", SWEEP_CASES.slice(-1));
      expect(sweep.files.length).toBe(3);
      for (const file of sweep.files) expect(restrictedProblems(file), file.name).toEqual([`${file.name}: ${restrictedWords[0]}`, `${file.name}: leftOut`]);
    } finally {
      brokenWords.length = 0;
    }
  }, 120_000);
});
