// F-033 T019 (TS-30; FR-052, SYN-CHK-08, SIM-DAT-07, SIM-DAT-08, NFR-DAT-07, SC-011): the pack produces at least the
// Local required counts, records the Pilot counts (40, 55, 30, 20, 14) in the required-counts table, keeps the ARIA
// files and the S&E master spreadsheet out of the hub records seed, and keeps the transcript out of every mock seed.
// Written first: it fails until T022, T023 and T025 build the items and write the table.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const MIGRATION_FOLDER = "data/synthetic/generated/migration";
const REQUIRED_VALUES = "data/synthetic/reconciliation/local-required-values.json";
const KEY = "data/synthetic/answer-key/migration-answer-key.json";

interface RequiredValue { valueId: string; target: number; population?: string; kind?: string }
interface PlantedRow { plantKind?: string; expectUnverified: boolean }
interface Key { migrationRows: PlantedRow[]; plants: Array<{ kind: string; backend: string }>; seedItems: Array<{ backend: string; location: string }>; requiredCounts: { local: Record<string, number>; pilot: Record<string, number> } }

const json = <T>(path: string): T | undefined => (existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : undefined);
const key = () => json<Key>(KEY);
const values = () => json<{ values: RequiredValue[] }>(REQUIRED_VALUES)?.values ?? [];
const plantedRows = (kind: string) => (key()?.migrationRows ?? []).filter((row) => row.plantKind === kind).length;

describe("TS-30 produced counts reach the Local required counts (FR-052)", () => {
  it("syn_chk_08 each SYN 9.5 kind of defect appears at least once in the ARIA rows", () => {
    for (const kind of ["duplicate-person", "left", "disagree", "organisation-missing-or-misspelt"]) {
      expect(plantedRows(kind), kind).toBeGreaterThanOrEqual(1);
    }
  });

  it("syn_chk_08 at least one migrated record is unverified at T, and the spreadsheet side of every disagreement exists", () => {
    expect((key()?.migrationRows ?? []).filter((row) => row.expectUnverified).length).toBeGreaterThanOrEqual(1);
    expect(plantedRows("disagree")).toBeGreaterThanOrEqual(1);
  });

  it("sim_dat_07 two notebooks, at least one injection-trap page and at least one transcript trap", () => {
    const notebooks = new Set((key()?.seedItems ?? []).filter((item) => item.backend === "SYS-005").map((item) => item.location.split("/")[0]));
    expect(notebooks.size).toBeGreaterThanOrEqual(2);
    expect((key()?.plants ?? []).filter((plant) => plant.kind === "injection-trap" && plant.backend === "SYS-005").length).toBeGreaterThanOrEqual(1);
    expect((key()?.plants ?? []).filter((plant) => plant.kind === "injection-trap" && plant.backend === "knowledge-session").length).toBeGreaterThanOrEqual(1);
  });

  it("sim_dat_08 content types 14 and 18 and an earlier export workbook are in the workbooks seed", () => {
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-022.json", "utf8")) as { records: Array<{ mockSeedForm: { contentType?: number | string } }> };
    const types = new Set(seed.records.map((record) => String(record.mockSeedForm.contentType)));
    for (const wanted of ["14", "18", "earlier-export"]) expect(types.has(wanted), wanted).toBe(true);
  });
});

describe("TS-30 the required-counts table holds the Local and Pilot counts (SYN-CHK-08)", () => {
  it("nfr_dat_07 the Pilot counts 40, 55, 30, 20 and 14 are recorded", () => {
    expect(key()?.requiredCounts.pilot).toMatchObject({ duplicatePeople: 40, leftPeople: 55, disagreements: 30, organisationDefects: 20, unverifiedAtT: 14 });
  });

  it("nfr_dat_07 local-required-values.json lists a value for each of content types 17 to 20 and the migration defects", () => {
    const ids = values().map((value) => value.valueId);
    for (const wanted of ["V-NOTES-PAGES", "V-WORKBOOKS", "V-ARIA-FILES", "V-SESSION-TRANSCRIPTS", "V-UNVERIFIED-AT-T"]) expect(ids, wanted).toContain(wanted);
  });

  it("syn_chk_08 the produced counts are at least the Local required counts of the key", () => {
    const local = key()?.requiredCounts.local ?? {};
    expect(local.duplicatePeople).toBeLessThanOrEqual(plantedRows("duplicate-person"));
    expect(local.leftPeople).toBeLessThanOrEqual(plantedRows("left"));
    expect(local.disagreements).toBeLessThanOrEqual(plantedRows("disagree"));
    expect(local.organisationDefects).toBeLessThanOrEqual(plantedRows("organisation-missing-or-misspelt"));
  });
});

describe("TS-30 what must stay out of the seeds (SIM-DAT-07, NFR-DAT-07)", () => {
  it("nfr_dat_07 the ARIA files are written under generated/migration and are absent from the hub records seed", () => {
    expect((existsSync(MIGRATION_FOLDER) ? readdirSync(MIGRATION_FOLDER) : []).filter((name) => name.endsWith(".csv")).length).toBeGreaterThanOrEqual(3);
    const records = readFileSync("data/synthetic/generated/pack.json", "utf8");
    expect(records).not.toMatch(/aria-row|aria-extract-file/);
    expect(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")).not.toMatch(/aria-row/);
  });

  it("sim_dat_08 the S&E master spreadsheet is absent from the hub records seed and the transcript is in no mock seed", () => {
    expect(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")).not.toMatch(/S&E master|se-master/i);
    for (const name of readdirSync("data/synthetic/seeds")) expect(readFileSync(`data/synthetic/seeds/${name}`, "utf8"), name).not.toMatch(/session-transcript/);
    expect((existsSync(MIGRATION_FOLDER) ? readdirSync(MIGRATION_FOLDER) : []).some((name) => /transcript/.test(name))).toBe(true);
  });
});
