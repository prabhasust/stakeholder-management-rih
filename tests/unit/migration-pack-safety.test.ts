// F-033 T018 (TS-29; FR-051, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-CHK-16, NFR-SEC-D07, SIM-DAT-01 to
// SIM-DAT-03, SIM-DAT-09, SIM-DAT-10): every page, row, workbook and transcript is safe synthetic data and exists in
// both forms. Written first: it fails until T022 to T024 build the items and both forms.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateSchema } from "../support/contract-validator";

const CONTRACTS = "specs/033-migration-import-and-knowledge/contracts";
const ONENOTE = `${CONTRACTS}/onenote-graph.openapi.yaml`;
const EXCEL = `${CONTRACTS}/excel-graph.openapi.yaml`;
const MIGRATION_FOLDER = "data/synthetic/generated/migration";
const SEEDS = ["data/synthetic/seeds/sys-005.json", "data/synthetic/seeds/sys-022.json"];

interface Item { itemId: string; simulatedMarking?: boolean; mockSeedForm: { fault?: string; castPeople?: string[]; title?: string; text?: string }; realInterfaceForm?: Record<string, unknown> }
const seedItems = (path: string) => (JSON.parse(readFileSync(path, "utf8")) as { records: Item[] }).records;
const packItems = (path: string) => seedItems(path).filter((item) => item.mockSeedForm.fault === undefined);
const everyText = () => {
  const files = existsSync(MIGRATION_FOLDER) ? readdirSync(MIGRATION_FOLDER).map((name) => join(MIGRATION_FOLDER, name)) : [];
  return [...SEEDS, ...files].map((path) => ({ path, text: readFileSync(path, "utf8") }));
};

describe("TS-29 both forms of every item exist and agree (SIM-DAT-10)", () => {
  it("sim_dat_10 every pack item holds a real-interface form and a seed form with the same title", () => {
    for (const path of SEEDS) {
      const items = packItems(path);
      expect(items.length, path).toBeGreaterThan(0);
      for (const item of items) {
        expect(item.realInterfaceForm, `${item.itemId} real-interface form`).toBeDefined();
        if (item.mockSeedForm.title !== undefined) expect(item.realInterfaceForm?.title ?? item.realInterfaceForm?.name, item.itemId).toBe(item.mockSeedForm.title);
      }
    }
  });

  it("sim_dat_10 the notes pages validate against onenote-graph.openapi.yaml Page", () => {
    for (const item of packItems(SEEDS[0]!)) expect(validateSchema(ONENOTE, "Page", item.realInterfaceForm), item.itemId).toEqual([]);
  });

  it("sim_dat_10 the workbooks validate against excel-graph.openapi.yaml DriveItem", () => {
    for (const item of packItems(SEEDS[1]!)) expect(validateSchema(EXCEL, "DriveItem", item.realInterfaceForm), item.itemId).toEqual([]);
  });

  it("fr_051 the ARIA files and the transcript exist as generated files", () => {
    const files = existsSync(MIGRATION_FOLDER) ? readdirSync(MIGRATION_FOLDER) : [];
    expect(files.filter((name) => name.endsWith(".csv")).length).toBeGreaterThanOrEqual(3);
    expect(files.some((name) => /transcript/.test(name))).toBe(true);
  });
});

describe("TS-29 the content is safe (SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SIM-DAT-01 to SIM-DAT-03)", () => {
  it("syn_saf_01 every email address uses one of the two simulation domains", () => {
    const texts = everyText();
    expect(texts.length).toBeGreaterThan(SEEDS.length);
    for (const { path, text } of texts) {
      const strays = [...text.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)].map((match) => match[1]!.toLowerCase())
        .filter((domain) => !["evo-sim.example", "gov-sim.example", "example.invalid"].includes(domain));
      expect(strays, path).toEqual([]);
    }
  });

  it("syn_saf_02 no government, financial or health identifier is found (tax file, card, bank, health card, phone-like and ABN-like numbers)", () => {
    const identifier = /\b\d{3}[ -]\d{3}[ -]\d{3}\b|\b(?:\d{4}[ -]){3}\d{4}\b|\b\d{2}[ -]\d{3}[ -]\d{3}[ -]\d{3}\b|\bBSB[: ]*\d{3}-?\d{3}\b|\b\d{10}\b/;
    for (const { path, text } of everyText()) expect(text.match(identifier)?.[0], path).toBeUndefined();
  });

  it("syn_saf_06 every seeded item carries the SIMULATED DATA marker", () => {
    for (const path of SEEDS) {
      expect((JSON.parse(readFileSync(path, "utf8")) as { marker: string }).marker).toBe("SIMULATED DATA");
      for (const item of seedItems(path)) expect(item.simulatedMarking, item.itemId).toBe(true);
    }
    for (const { path, text } of everyText().filter(({ path }) => !path.includes("seeds"))) expect(text, path).toMatch(/SIMULATED DATA/);
  });

  it("sim_dat_09 every person a notes page names is in the pack's cast", () => {
    const cast = new Set<string>();
    const castFile = "data/synthetic/generated/pack.json";
    expect(existsSync(castFile), castFile).toBe(true);
    for (const match of readFileSync(castFile, "utf8").matchAll(/\b(?:EVO|GOV)-\d{3}\b/g)) cast.add(match[0]);
    for (const item of packItems(SEEDS[0]!)) for (const person of item.mockSeedForm.castPeople ?? []) expect(cast.has(person), `${item.itemId} names ${person}`).toBe(true);
  });

  it("syn_chk_16 screening is recorded as a test list only", () => {
    expect(readFileSync("data/synthetic/screening-record.ts", "utf8")).toMatch(/screened against a test list only/);
  });
});
