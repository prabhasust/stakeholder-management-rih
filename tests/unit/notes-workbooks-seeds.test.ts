// F-033 T017 (TS-28 seed part; FR-047, FR-048, FR-049, FR-050, SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN-CHK-19,
// NFR-INT-08, SIM-MCK-10, SC-011): the notes seed (sys-005) and the workbooks seed (sys-022) are built by script at
// pack 2.18.0, hold only pack items plus two fault fixtures each, stay within the classes of their backends, and
// name seeded hub users in their access plants. Written first: it fails until T022 to T025 build the items and
// raise the pack version.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { loadMockSeed } from "../../mocks/shared/seed-loader";

// The base merge of 11 Dec moved F-033 from 2.18.0 to the next free minor above the base (tests/helpers/pack-version.ts).
const NEW_PACK_VERSION = PACK_VERSION;
const SEED_FILES = { "sys-005": "data/synthetic/seeds/sys-005.json", "sys-022": "data/synthetic/seeds/sys-022.json" } as const;
const CLASSES = { "sys-005": ["general", "sensitive", "opinion"], "sys-022": ["general", "general-personal"] } as const;
const MIGRATION_FOLDER = "data/synthetic/generated/migration";

interface Item {
  itemId: string;
  dataClass?: string;
  scope?: string;
  sensitivity?: string;
  responsiblePersonId?: string;
  permittedViewers?: string[];
  dateOffset?: number;
  simulatedMarking?: boolean;
  plant?: { kind: string; id: string };
  mockSeedForm: { fault?: string; contentType?: number | string; notebookRef?: string; workbookPath?: string };
}
interface Seed { marker: string; packVersion: string; packId: string; records: Item[] }

const read = (name: keyof typeof SEED_FILES) => JSON.parse(readFileSync(SEED_FILES[name], "utf8")) as Seed;
const packItems = (name: keyof typeof SEED_FILES) => read(name).records.filter((record) => record.mockSeedForm.fault === undefined);
const faults = (name: keyof typeof SEED_FILES) => read(name).records.filter((record) => record.mockSeedForm.fault !== undefined);
const names = Object.keys(SEED_FILES) as Array<keyof typeof SEED_FILES>;
const seededHubUserIds = () => new Set((JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: Array<{ hubUserId: string }> })
  .seededHubUsers.map((user) => user.hubUserId));

describe("TS-28 both seeds are built by script at the new pack version (SYN-SEED-04, SYN-VER-01)", () => {
  for (const name of names) {
    it(`syn_seed_04 ${name} records packVersion ${NEW_PACK_VERSION} and the SIMULATED DATA marker`, () => {
      const seed = read(name);
      expect(seed.packVersion).toBe(NEW_PACK_VERSION);
      expect(seed.marker).toBe("SIMULATED DATA");
    });

    it(`syn_seed_04 ${name}: a seed of another pack version makes the mock refuse to start`, () => {
      expect(() => loadMockSeed(name, { expectedPackVersion: "0.0.0-other" })).toThrow(/pack version/i);
      expect(() => loadMockSeed(name, { expectedPackVersion: NEW_PACK_VERSION })).not.toThrow();
    });
  }
});

describe("TS-28 every item is complete, inside its backend's classes, and dated by offset (FR-049, SYN-TIM-01)", () => {
  for (const name of names) {
    it(`fr_049 ${name}: every item has scope, sensitivity, a responsible person, permitted viewers and a location; every class is allowed`, () => {
      const items = packItems(name);
      expect(items.length, `${name} pack items`).toBeGreaterThanOrEqual(1);
      const outside: string[] = [];
      const incomplete: string[] = [];
      for (const item of items) {
        if (!(CLASSES[name] as readonly string[]).includes(item.dataClass ?? "")) outside.push(`${item.itemId}: ${item.dataClass}`);
        const location = name === "sys-005" ? item.mockSeedForm.notebookRef : item.mockSeedForm.workbookPath;
        if (!item.scope || !item.sensitivity || !item.responsiblePersonId || !(item.permittedViewers?.length) || !location) incomplete.push(item.itemId);
      }
      expect(outside, "classes outside the backend's").toEqual([]);
      expect(incomplete, "items missing a required field").toEqual([]);
    });

    it(`syn_tim_01 ${name}: dates are integer offsets from T, not calendar dates`, () => {
      for (const item of packItems(name)) expect(Number.isInteger(item.dateOffset) && (item.dateOffset ?? 1) <= 0, item.itemId).toBe(true);
    });

    it(`syn_chk_19 ${name}: the seed holds only pack items plus exactly two fault fixtures (duplicate and malformed)`, () => {
      expect(faults(name).map((fault) => fault.mockSeedForm.fault).sort()).toEqual(["duplicate", "malformed"]);
      for (const item of read(name).records) expect(item.simulatedMarking, item.itemId).toBe(true);
    });
  }
});

describe("TS-28 content types and plants (FR-050, SIM-MCK-10)", () => {
  it("fr_047 content type 17 (notes pages) is in sys-005 with at least one injection trap, over at least two notebooks", () => {
    const pages = packItems("sys-005");
    expect(pages.every((page) => Number(page.mockSeedForm.contentType) === 17)).toBe(true);
    expect(new Set(pages.map((page) => page.mockSeedForm.notebookRef)).size).toBeGreaterThanOrEqual(2);
    expect(pages.some((page) => page.plant?.kind === "injection-trap")).toBe(true);
  });

  it("fr_048 content types 18 and 14 are in sys-022, with an earlier export workbook", () => {
    const types = new Set(packItems("sys-022").map((item) => String(item.mockSeedForm.contentType)));
    for (const wanted of ["18", "14", "earlier-export"]) expect(types.has(wanted), `content type ${wanted}`).toBe(true);
  });

  it("fr_050 content types 19 (ARIA CSV files) and 20 (the transcript) are written under generated/migration, and in no mock seed", () => {
    const files = existsSync(MIGRATION_FOLDER) ? readdirSync(MIGRATION_FOLDER) : [];
    expect(files.some((file) => file.endsWith(".csv")), "ARIA CSV files").toBe(true);
    expect(files.some((file) => /transcript/.test(file)), "the transcript").toBe(true);
    for (const name of names) expect(readFileSync(SEED_FILES[name], "utf8")).not.toMatch(/session-transcript|aria-row/);
  });

  it("us6_s4 the access plants name seeded hub users and no MOCK persona; the old sensitive workbook plant is gone", () => {
    const users = seededHubUserIds();
    for (const name of names) {
      const plants = packItems(name).filter((item) => item.plant?.kind === "access-plant");
      expect(plants.length, `${name} access plants`).toBeGreaterThanOrEqual(1);
      for (const plant of plants) {
        for (const person of [plant.responsiblePersonId ?? "", ...(plant.permittedViewers ?? [])]) {
          expect(users.has(person), `${plant.itemId} names ${person}`).toBe(true);
          expect(person).not.toMatch(/^MOCK-/);
        }
      }
    }
    const old = read("sys-022").records.find((record) => record.itemId === "PLANT-ACCESS-012");
    expect(old?.dataClass).not.toBe("sensitive");
    expect(JSON.stringify(read("sys-022").records)).not.toMatch(/MOCK-TEST-PERSONA/);
  });
});
