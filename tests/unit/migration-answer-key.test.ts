// F-033 T016 (TS-28 coverage part; FR-054, FR-055, SYN-KEY-02, SYN-KEY-03, SYN-KEY-04, SYN-KEY-06, SYN-SEED-06, SC-012):
// the migration, notes and workbooks answer key validates against its contract, covers every seeded notes and
// workbooks item, every migration row, every batch, every page and the transcript, every plant, fault fixture and
// injection trap, and is imported by no hub or mock module. Written first: it fails until T021 writes the key and
// T022 and T023 add the items it describes.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const KEY_PATH = "data/synthetic/answer-key/migration-answer-key.json";
const SCHEMA_PATH = "specs/033-migration-import-and-knowledge/contracts/migration-answer-key.schema.json";
const SEEDS = { "SYS-005": "data/synthetic/seeds/sys-005.json", "SYS-022": "data/synthetic/seeds/sys-022.json" } as const;
const MIGRATION_FILES = "data/synthetic/generated/migration";

interface SeedRecord { itemId: string; mockSeedForm?: { fault?: string } }
interface Key {
  packVersion: string;
  seedItems: Array<{ itemId: string; backend: string; tests: unknown[] }>;
  migrationRows: Array<{ file: string; rowNumber: number; expectedOutcome: string; expectedReason?: string | null; mergeTargetKey?: string | null; expectUnverified: boolean; conflictLines: unknown[] }>;
  batches: Array<{ file: string; reconciliation: unknown[] }>;
  extractions: Array<{ sourceKind: string; sourceId: string }>;
  plants: Array<{ plantId: string; kind: string; backend: string }>;
  exports: Array<{ allowed: boolean }>;
  requiredCounts: { local: Record<string, number>; pilot: Record<string, number> };
}

const readJson = <T>(path: string): T | undefined => (existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : undefined);
const key = () => readJson<Key>(KEY_PATH);
const seedRecords = (backend: keyof typeof SEEDS) => readJson<{ records: SeedRecord[] }>(SEEDS[backend])?.records ?? [];
/** Pack items only: the two fault fixtures of each mock are plants, not items. */
const packItems = (backend: keyof typeof SEEDS) => seedRecords(backend).filter((record) => record.mockSeedForm?.fault === undefined);
const csvDataRows = (file: string) => readFileSync(join(MIGRATION_FILES, file), "utf8").split(/\r?\n/).filter((line) => line.trim() !== "").length - 1;

describe("TS-28 the migration answer key validates and is complete (FR-054)", () => {
  it("syn_key_02 the key exists and validates against migration-answer-key.schema.json", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    expect(key(), KEY_PATH).toBeDefined();
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 2))).toBe(true);
  });

  it("syn_key_02 the case count is greater than 0", () => {
    const k = key();
    expect((k?.seedItems.length ?? 0) + (k?.migrationRows.length ?? 0) + (k?.extractions.length ?? 0)).toBeGreaterThan(0);
  });

  it("syn_key_06 every seeded notes and workbooks item has an entry naming its backend and the expected result of each test that uses it", () => {
    const entries = key()?.seedItems ?? [];
    for (const backend of Object.keys(SEEDS) as Array<keyof typeof SEEDS>) {
      const items = packItems(backend);
      expect(items.length, `${backend} holds pack items`).toBeGreaterThan(0);
      for (const item of items) {
        const entry = entries.find((candidate) => candidate.itemId === item.itemId);
        expect(entry, `${backend} ${item.itemId}`).toBeDefined();
        expect(entry?.backend).toBe(backend);
        expect(entry?.tests.length ?? 0).toBeGreaterThan(0);
      }
    }
  });

  it("us7_s2 every migration row of every ARIA file has an outcome, a reason rule, a merge target rule, an unverified flag and its conflict lines", () => {
    const files = existsSync(MIGRATION_FILES) ? readdirSync(MIGRATION_FILES).filter((name) => name.endsWith(".csv")) : [];
    expect(files.length, "ARIA CSV files under generated/migration").toBeGreaterThan(0);
    const rows = key()?.migrationRows ?? [];
    for (const file of files) {
      const ofFile = rows.filter((row) => row.file === file);
      expect(ofFile.length, `${file} rows in the key`).toBe(csvDataRows(file));
    }
    for (const row of rows) {
      expect(["loaded", "merged", "rejected"], `${row.file}#${row.rowNumber}`).toContain(row.expectedOutcome);
      expect(typeof row.expectUnverified).toBe("boolean");
      expect(Array.isArray(row.conflictLines)).toBe(true);
      if (row.expectedOutcome === "merged") expect(row.mergeTargetKey, `${row.file}#${row.rowNumber} merges somewhere`).toBeTruthy();
    }
  });

  it("us7_s3 every batch has the expected reconciliation counts, and they add up per table", () => {
    const batches = key()?.batches ?? [];
    expect(batches.length).toBeGreaterThan(0);
    for (const batch of batches) {
      expect(batch.reconciliation.length, batch.file).toBeGreaterThan(0);
      for (const line of batch.reconciliation as Array<{ table: string; sourceRows: number; loaded: number; merged: number; rejected: number }>) {
        expect(line.loaded + line.merged + line.rejected, `${batch.file} ${line.table}`).toBe(line.sourceRows);
      }
    }
  });

  it("us7_s4 every page of the notes seed and the session transcript has an extraction entry", () => {
    const extractions = key()?.extractions ?? [];
    for (const page of packItems("SYS-005")) {
      expect(extractions.some((entry) => entry.sourceKind === "onenote-page" && entry.sourceId === page.itemId), page.itemId).toBe(true);
    }
    expect(extractions.some((entry) => entry.sourceKind === "knowledge-session"), "the transcript").toBe(true);
  });

  it("us7_s5 every access plant, fault fixture and injection trap has an entry", () => {
    const plants = key()?.plants ?? [];
    for (const backend of Object.keys(SEEDS) as Array<keyof typeof SEEDS>) {
      const faults = seedRecords(backend).filter((record) => record.mockSeedForm?.fault !== undefined);
      expect(faults.length, `${backend} fault fixtures`).toBe(2);
      for (const fault of faults) expect(plants.some((plant) => plant.plantId === fault.itemId), fault.itemId).toBe(true);
      expect(plants.some((plant) => plant.backend === backend && plant.kind === "access-plant"), `${backend} access plant`).toBe(true);
    }
    expect(plants.some((plant) => plant.kind === "injection-trap" && plant.backend === "SYS-005"), "page injection trap").toBe(true);
    expect(plants.some((plant) => plant.kind === "injection-trap" && plant.backend === "knowledge-session"), "transcript injection trap").toBe(true);
  });

  it("us7_s6 the exports follow Q5 option A and the required counts hold the Local minimums and the Pilot numbers", () => {
    const k = key();
    expect(k?.exports.some((entry) => entry.allowed)).toBe(true);
    expect(k?.exports.some((entry) => !entry.allowed)).toBe(true);
    expect(k?.requiredCounts.pilot).toMatchObject({ duplicatePeople: 40, leftPeople: 55, disagreements: 30, organisationDefects: 20, unverifiedAtT: 14 });
    for (const [name, count] of Object.entries(k?.requiredCounts.local ?? {})) expect(count, name).toBeGreaterThanOrEqual(1);
  });
});

describe("TS-28 the key is test material only (SYN-KEY-04, NFR-SEC-D07)", () => {
  /** Every source file under the folders the hub, a mock or a connector runs from. */
  function sourceFiles(folder: string): string[] {
    return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      if (entry.name === "node_modules" || entry.name === "dist") return [];
      const path = join(folder, entry.name);
      return entry.isDirectory() ? sourceFiles(path) : /\.(ts|tsx|js|mjs)$/.test(entry.name) ? [path] : [];
    });
  }

  it("syn_key_04 no module under services/, mocks/, connectors/, apps/ or packages/ names the migration answer key", () => {
    const naming = ["services", "mocks", "connectors", "apps", "packages"].filter(existsSync).flatMap(sourceFiles)
      .filter((file) => /migration-answer-key/.test(readFileSync(file, "utf8")));
    expect(naming).toEqual([]);
  });

  it("syn_key_04 the key is for the pack version of pack.json", () => {
    const pack = readJson<{ packVersion: string }>("data/synthetic/config/pack.json");
    expect(key()?.packVersion).toBe(pack?.packVersion);
  });
});
