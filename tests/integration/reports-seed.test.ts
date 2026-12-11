// F-027 T008 (T-SEED-01, T-SEED-02, T-SEED-03; FR-006, FR-042, FR-044, FR-046; SYN-SEED-01 to SYN-SEED-05, SYN-CHK-15):
// the reports seed `sys-008` is built by script from the pack, carries the new pack version and the marker, validates
// against its schema, and each seed build rule SB-RPT-01 to SB-RPT-07 fails the build on a planted violation.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assertReportsSeed, reportsSeedProblems, REPORTS_SEED_IDS } from "../../data/synthetic/reports-seed";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { SIMULATED_DATASET_ID, SIMULATED_REPORT_ID, SIMULATED_WORKSPACE_ID } from "../../connectors/reports/settings";
import { queryRows, rowsOf, startReportsMockAlone } from "../helpers/reports-mock-harness";
import { columnsOf, ordinaryRows, packConfig, packPlants, recordsSeed, reportsKey, reportsSeed, tableOf } from "../support/reports-pack-files";
import { PACK_VERSION } from "../helpers/pack-version";

const SCHEMA_PATH = "specs/027-dashboards-and-role-based/contracts/reports-seed.schema.json";
// DEC-F027-01: the base minor plus one (T002 read the base 2.15.0). Since the base merge it is the branch's version from
// pack-version.ts (2.25.0 on the F-015 branch: F-020 holds 2.23.0 on the base and F-033 takes 2.24.0).
const NEW_PACK_VERSION = PACK_VERSION;

function seedValidator() {
  const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, allErrors: true });
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  addFormats(ajv);
  return ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
}

const checkInputs = () => ({ recordsSeed: recordsSeed(), plants: packPlants() });
const firstRow = (seed: MockSeed, table: string) => ordinaryRows(seed).find((row) => tableOf(row) === table)!;

describe("T-SEED-01 and T-SEED-02: the seed's version, marker, shape and access fields", () => {
  it("is at the new pack version, the version the pack records, and carries the marker", () => {
    const seed = reportsSeed();
    expect(packConfig().packVersion).toBe(NEW_PACK_VERSION);
    expect(seed.packVersion).toBe(NEW_PACK_VERSION);
    expect(seed).toMatchObject({ seedName: "sys-008", targetSysId: "SYS-008", targetConId: "CON-10", marker: "SIMULATED DATA", packId: packConfig().packId });
  });

  it("validates against reports-seed.schema.json", () => {
    const validate = seedValidator();
    const seed = reportsSeed();
    expect(validate(seed), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(seed.records.length).toBeGreaterThan(100);
  });

  it("uses the simulated ids the connector's settings default to", () => {
    expect(REPORTS_SEED_IDS).toEqual({ groupId: SIMULATED_WORKSPACE_ID, reportId: SIMULATED_REPORT_ID, datasetId: SIMULATED_DATASET_ID });
    expect(reportsSeed().report).toMatchObject({ groupId: SIMULATED_WORKSPACE_ID, reportId: SIMULATED_REPORT_ID, datasetId: SIMULATED_DATASET_ID });
  });

  it("gives every row scope, sensitivity, responsible person id, permitted viewers and dataClass, and has seven row rules", () => {
    const seed = reportsSeed();
    expect(seed.rowRules).toHaveLength(7);
    for (const row of seed.records) {
      expect(row.scope, row.itemId).toBeTruthy();
      expect(row.sensitivity, row.itemId).toBeTruthy();
      expect(typeof row.responsiblePersonId, row.itemId).toBe("string");
      expect(Array.isArray(row.permittedViewers), row.itemId).toBe(true);
      expect(row.dataClass, row.itemId).toBeTruthy();
    }
  });
});

describe("seed build rules fail the build on a planted violation and pass on the real pack", () => {
  it("passes every rule on the real seed", () => {
    expect(reportsSeedProblems(reportsSeed(), checkInputs())).toEqual([]);
  });

  it("SB-RPT-01: a row whose source record is not in the records seed", () => {
    const seed = reportsSeed();
    firstRow(seed, "Organisations").mockSeedForm.sourceRecordId = "11111111-1111-4111-8111-111111111111";
    expect(reportsSeedProblems(seed, checkInputs()).join()).toContain("SB-RPT-01");
    expect(() => assertReportsSeed(seed, checkInputs())).toThrow(/SB-RPT-01/);
  });

  it("SB-RPT-01: a row with another scope than its source record", () => {
    const seed = reportsSeed();
    const row = firstRow(seed, "Organisations");
    row.scope = row.scope === "network" ? "retail-facing" : "network";
    expect(reportsSeedProblems(seed, checkInputs()).join()).toContain("SB-RPT-01");
  });

  it("SB-RPT-02: a row made from a record that is archived in the records seed", () => {
    const seed = reportsSeed();
    const records = recordsSeed();
    const sourceId = String(firstRow(seed, "Interactions").mockSeedForm.sourceRecordId);
    const source = records.records.find((record) => record.mockSeedForm.srih_interactionid === sourceId)!;
    source.mockSeedForm.statecode = 1;
    expect(reportsSeedProblems(seed, { recordsSeed: records, plants: packPlants() }).join()).toContain("SB-RPT-02");
  });

  it("SB-RPT-03: a hidden free-text value, and the opinion marker, in the seed", () => {
    const records = recordsSeed();
    const notes = String(records.records.find((record) => typeof record.mockSeedForm.srih_notes === "string" && String(record.mockSeedForm.srih_notes).length > 8)!.mockSeedForm.srih_notes);
    const withNotes = reportsSeed();
    columnsOf(firstRow(withNotes, "Interactions")).subject = notes;
    expect(reportsSeedProblems(withNotes, checkInputs()).join()).toContain("SB-RPT-03");
    const withMarker = reportsSeed();
    columnsOf(firstRow(withMarker, "Interactions")).subject = "A subject with OPINION-MARKER-CON10-014 in it";
    expect(reportsSeedProblems(withMarker, checkInputs()).join()).toContain("SB-RPT-03");
  });

  it("SB-RPT-04: no Retail-facing interaction, and a month that holds too many interactions", () => {
    const noRetail = reportsSeed();
    noRetail.records = noRetail.records.filter((row) => !(tableOf(row) === "Interactions" && row.scope === "retail-facing"));
    expect(reportsSeedProblems(noRetail, checkInputs()).join()).toContain("SB-RPT-04");
    const oneMonth = reportsSeed();
    for (const row of oneMonth.records.filter((candidate) => tableOf(candidate) === "Interactions" && candidate.sensitivity !== "restricted")) columnsOf(row).occurredOn = -100;
    expect(reportsSeedProblems(oneMonth, checkInputs()).join()).toContain("over 25%");
  });

  it("SB-RPT-05: no restricted plant row for a scope, and a rule that gives restricted rows", () => {
    const noPlant = reportsSeed();
    noPlant.records = noPlant.records.filter((row) => row.sensitivity !== "restricted");
    expect(reportsSeedProblems(noPlant, checkInputs()).join()).toContain("SB-RPT-05");
    const badRule = reportsSeed();
    badRule.rowRules![0].givesSensitivities = ["general", "restricted"];
    expect(reportsSeedProblems(badRule, checkInputs()).join()).toContain("SB-RPT-05");
  });

  it("SB-RPT-06: a date held as a calendar date and not as an offset from T", () => {
    const seed = reportsSeed();
    columnsOf(firstRow(seed, "Interactions")).occurredOn = "2026-01-01";
    expect(reportsSeedProblems(seed, checkInputs()).join()).toContain("SB-RPT-06");
  });

  it("SB-RPT-07: an item that is not in the pack and not one of the two fixtures", () => {
    const seed = reportsSeed();
    seed.records.push({ ...structuredClone(firstRow(seed, "Organisations")), itemId: "EXTRA-ROW-1" });
    expect(reportsSeedProblems(seed, checkInputs()).join()).toContain("SB-RPT-07");
  });
});

describe("T-SEED-03: dates are re-based, so the filter case that names a period finds the rows the answer key names", () => {
  it("counts the seed's interaction rows in FC-DATE's period for a viewer who may see all of them, as the key's months do", () => {
    const key = reportsKey();
    const dateCase = key.filterCases.find((filterCase) => filterCase.filterCaseId === "FC-DATE")!;
    const viewer = key.viewers["V4-EXEC-RES"];
    const fromMinutes = dateCase.fromOffsetDays! * 1440;
    const toMinutes = (dateCase.toOffsetDays! + 1) * 1440;
    const seeded = ordinaryRows(reportsSeed()).filter((row) => tableOf(row) === "Interactions" && row.permittedViewers.includes(viewer)
      && Number(columnsOf(row).occurredOn) >= fromMinutes && Number(columnsOf(row).occurredOn) < toMinutes).length;
    const entry = key.figures.find((figure) => figure.view === "executive" && figure.viewer === "V4-EXEC-RES" && figure.filterCaseId === "FC-DATE")!;
    const months = Object.entries(entry.figures!).filter(([figureId]) => figureId.startsWith("engagement-activity/month:"));
    const keyed = months.reduce((sum, [, count]) => sum + count, 0);
    // P10: a count of 0 cases is a failure, not a pass.
    expect(months.length).toBeGreaterThan(0);
    expect(seeded).toBeGreaterThan(0);
    expect(seeded).toBe(keyed);
  });

  // A run day far from the day the seed was built, so rows that kept the seed's own dates would not be found.
  it("finds the same number of rows in the started mock, with dates re-based to its run day", async () => {
    const key = reportsKey();
    const dateCase = key.filterCases.find((filterCase) => filterCase.filterCaseId === "FC-DATE")!;
    const entry = key.figures.find((figure) => figure.view === "executive" && figure.viewer === "V4-EXEC-RES" && figure.filterCaseId === "FC-DATE")!;
    const keyed = Object.entries(entry.figures!).filter(([figureId]) => figureId.startsWith("engagement-activity/month:")).reduce((sum, [, count]) => sum + count, 0);
    const runDay = Date.UTC(2031, 2, 15);
    const mock = await startReportsMockAlone({ simulationNow: new Date(runDay + 13 * 3_600_000) });
    try {
      const rows = rowsOf(await queryRows(mock, "Interactions", { viewer: key.viewers["V4-EXEC-RES"] }));
      const from = runDay + dateCase.fromOffsetDays! * 86_400_000;
      const to = runDay + (dateCase.toOffsetDays! + 1) * 86_400_000;
      const inPeriod = rows.filter((row) => {
        const occurredOn = Date.parse(String(row["Interactions[occurredOn]"]));
        return occurredOn >= from && occurredOn < to;
      });
      expect(keyed).toBeGreaterThan(0);
      expect(inPeriod).toHaveLength(keyed);
    } finally {
      await mock.close();
    }
  });
});
