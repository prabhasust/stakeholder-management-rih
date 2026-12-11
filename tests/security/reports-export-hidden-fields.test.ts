// F-027 T072 (T-HID-01 for the files; FR-019, NFR-PRV-04, FS-INT-06): no export or board pack holds a hidden field's
// value, an opinion marker or a person's name, in any part.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { brokenWords } from "../helpers/reports-broken-export-content";
import { exportsOf,foundIn, mayExport, SWEEP_CASES, type ExportedFile } from "../helpers/reports-export-sweep";
import { BUSINESS_VIEWERS, startReportsSystem, type ReportsSystem } from "../helpers/reports-system";
import { packPlants, recordsSeed } from "../support/reports-pack-files";

vi.mock("../../services/bff/src/reports/export-content", async (importOriginal) =>
  (await import("../helpers/reports-broken-export-content.js")).breakableExportContent(await importOriginal()));

// The columns of the records seed no report may carry (data-model section 3).
const HIDDEN_COLUMNS = [
  "srih_notes", "srih_stakeholderviews", "srih_summary", "srih_decisions", "srih_outcomes", "srih_actions", "srih_description",
  "srih_comment", "srih_note",
];
const PERSON_COLUMNS = ["fullname", "emailaddress1"];
// Titles and organisation names are report text; a hidden value that merely repeats one cannot be told apart from it.
const SHOWN_COLUMNS = ["srih_title", "srih_subject", "name", "srih_name"];
// Shorter hidden values are ordinary words that a label may hold by chance. A person's name is looked for however short.
const SHORTEST_TELLING_VALUE = 14;

const forms = recordsSeed().records.map((item) => item.mockSeedForm as Record<string, unknown>);
const valuesOf = (columns: string[]) => forms.flatMap((form) => columns.flatMap((column) => (typeof form[column] === "string" ? [form[column] as string] : [])));
const shownValues = valuesOf(SHOWN_COLUMNS);
const notShown = (value: string) => !shownValues.some((shown) => shown.includes(value));
const marker = (packPlants().filterPlants.find((plant) => plant.plantId === "FILTER-014") as unknown as { marker: string }).marker;
const hiddenValues = [...new Set(valuesOf(HIDDEN_COLUMNS).filter((value) => value.length >= SHORTEST_TELLING_VALUE))].filter(notShown);
const personNames = [...new Set(valuesOf(PERSON_COLUMNS).filter((value) => value.length > 0))].filter(notShown);
const forbidden = [marker, ...hiddenValues, ...personNames];

const problemsOf = (file: ExportedFile) => foundIn(file, forbidden).map((value) => `${file.name}: ${value}`);

let hub: ReportsSystem;
beforeAll(async () => { hub = await startReportsSystem(); }, 300_000);
afterAll(async () => { await hub?.stop(); }, 60_000);

describe("T-HID-01 no hidden field, opinion marker or person in a file", () => {
  it.each(BUSINESS_VIEWERS)("%s", async (viewer) => {
    const sweep = await exportsOf(hub, viewer);

    expect(hiddenValues.length).toBeGreaterThan(50);
    expect(personNames.length).toBeGreaterThan(0);
    if (!mayExport(viewer)) {
      expect(sweep.files).toEqual([]);
      return;
    }
    expect(sweep.files.length).toBeGreaterThan(0);
    expect(sweep.files.flatMap(problemsOf)).toEqual([]);
  }, 600_000);

  // The sweep seen to fail: the broken copy puts a hidden value, the marker and a person into the file.
  it("finds a hidden value, the marker and a name added to the file", async () => {
    const planted = [marker, hiddenValues[0], personNames[0]];
    brokenWords.push(...planted);
    try {
      const sweep = await exportsOf(hub, "V1-NET-ENG-GEN", SWEEP_CASES.slice(-1));
      expect(sweep.files.length).toBe(3);
      for (const file of sweep.files) {
        for (const value of planted) expect(problemsOf(file), file.name).toContain(`${file.name}: ${value}`);
      }
    } finally {
      brokenWords.length = 0;
    }
  }, 120_000);
});
