// T-SEED-01, T-SEED-05, T-SEED-06, T-SEED-07, T-SEED-08 for the warehouse, reference database and reporting seeds (F-042).
// Covers FR-025, FR-026, FR-027, FS-DM-07, NFR-SEC-D07, SYN-SEED-01 to -03, SYN-SEED-05, SYN-CHK-15 to -19, SYN-EXT-01, -04,
// SYN-PRN-09, SYN-SAF-09, SIM-DAT-10, SIM-PRN-01, SIM-PRN-08.
// P10: expected values come from the pack and from the sys-006 seed, and every check that looks at seeded records counts
// what it checked through the T039 helper, so a test that found nothing fails.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { reconcileSeedWithPack } from "../../data/synthetic/derive-seeds";
import { loadScreeningResources, matchAgainstList } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { expectRanAtLeastOne, runAnswerKeyCases } from "../helpers/answer-key-cases";
import { builtLocalPack } from "../helpers/built-local-pack";
import { isBriefingItem } from "../support/briefing-pack";
import { isF045Item } from "../support/f045-added-rows";
import {
  OWN_G_COMMITMENT_ID, countedRecords, eightClassItemId, expectedHubSeed, isFixture, isTestItem, widerSeedProblems, type SeedLike,
} from "../helpers/wider-seed-counts";

const { pack, plants, seeds } = builtLocalPack();
const TARGETS = ["SYS-016", "SYS-025", "SYS-026"];
const seedOf = (sysId: string): SeedLike => seeds.find((seed) => seed.targetSysId === sysId) as unknown as SeedLike;
const fileOf = (sysId: string): string => `data/synthetic/seeds/${sysId.toLowerCase()}.json`;
const packVersion = (JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string }).packVersion;

/** The case list of a seed: one case per counted record, the expected value being what the pack says about it. */
function hubCases(sysId: "SYS-016" | "SYS-026") {
  const expected = expectedHubSeed(pack.items, plants, sysId);
  return expected.ids.map((id) => ({ name: `${sysId} ${id}`, expected: { mustExclude: expected.mustExclude.has(id) } }));
}

describe("T-SEED-01 each seed is written by the generator, with its marker, version and access fields", () => {
  it("is byte-identical to the seed the generator builds now, so a second run changes nothing", () => {
    for (const sysId of TARGETS) {
      const written = readFileSync(fileOf(sysId), "utf8");
      expect(JSON.parse(written), sysId).toEqual(JSON.parse(canonicalJson(seedOf(sysId))));
    }
  });

  it("carries the marker, the pack version, and scope, sensitivity, responsible person and viewers on every record", () => {
    let checked = 0;
    for (const sysId of TARGETS) {
      const seed = JSON.parse(readFileSync(fileOf(sysId), "utf8")) as { marker: string; packVersion: string; records: Array<Record<string, unknown>> };
      expect(seed.marker).toBe("SIMULATED DATA");
      expect(seed.packVersion).toBe(packVersion);
      for (const record of seed.records) {
        expect(record.scope, `${sysId} ${record.itemId}`).toEqual(expect.any(String));
        expect(record.sensitivity, `${sysId} ${record.itemId}`).toEqual(expect.any(String));
        expect(record.responsiblePersonId, `${sysId} ${record.itemId}`).toEqual(expect.any(String));
        expect(record.permittedViewers, `${sysId} ${record.itemId}`).toEqual(expect.any(Array));
        checked += 1;
      }
    }
    expectRanAtLeastOne(checked);
  });
});

describe("T-SEED-05 every seed item except the 2 fault fixtures is in the pack", () => {
  it("reconciles each of the three seeds with the pack", () => {
    for (const sysId of TARGETS) expect(reconcileSeedWithPack(pack, seeds.find((seed) => seed.targetSysId === sysId)!), sysId).toBe(true);
  });

  it("refuses a seed that holds an item the pack does not", () => {
    const seed = structuredClone(seeds.find((candidate) => candidate.targetSysId === "SYS-025")!);
    seed.records.unshift({ ...seed.records[0]!, itemId: "NOT-IN-THE-PACK-001" });
    expect(reconcileSeedWithPack(pack, seed)).toBe(false);
  });
});

describe("T-SEED-06 the FR-026 counts, computed from the pack, equal the seeds", () => {
  it("finds no disagreement between the pack and the three seeds", () => {
    expect(widerSeedProblems(pack.items, plants, seeds as unknown as SeedLike[])).toEqual([]);
  });

  it("marks mustExclude on exactly the restricted, ring-fenced, opinion-holding and planted records", () => {
    for (const sysId of ["SYS-016", "SYS-026"] as const) {
      const byId = new Map(countedRecords(seedOf(sysId)).map((record) => [record.itemId, record]));
      const ran = runAnswerKeyCases(hubCases(sysId), ({ name, expected }) => {
        const record = byId.get(name.split(" ")[1]!);
        expect(record?.mockSeedForm.mustExclude === true, name).toBe(expected.mustExclude);
      });
      expectRanAtLeastOne(ran);
    }
  });

  it("fails when the warehouse seed holds a hub-wide or Network-and-Retail-facing item (A-08)", () => {
    for (const scope of ["hub-wide", "network-and-retail-facing"]) {
      const broken = structuredClone(seeds) as unknown as SeedLike[];
      const warehouse = broken.find((seed) => seed.targetSysId === "SYS-016")!;
      warehouse.records.push({ ...warehouse.records[0]!, itemId: `EXTRA-${scope}`, scope });
      expect(widerSeedProblems(pack.items, plants, broken).join("\n"), scope).toContain("A-08");
    }
  });

  it("fails on other than 300 reference rows, and below each A-06 minimum", () => {
    const withRows = (change: (rows: SeedLike["records"]) => SeedLike["records"]) => {
      const broken = structuredClone(seeds) as unknown as SeedLike[];
      const reference = broken.find((seed) => seed.targetSysId === "SYS-025")!;
      reference.records = change(reference.records);
      return widerSeedProblems(pack.items, plants, broken).join("\n");
    };
    expect(withRows((rows) => { const first = countedRecords({ targetSysId: "", records: rows })[0]; return rows.filter((row) => row !== first); })).toContain("not 300");
    expect(withRows((rows) => rows.map((row) => (row.scope === "retail-facing" ? { ...row, scope: "network" } : row)))).toContain("A-06");
    expect(withRows((rows) => rows.map((row) => (row.sensitivity === "sensitive" ? { ...row, sensitivity: "general" } : row)))).toContain("Sensitive");
    expect(withRows((rows) => rows.map((row) => ({ ...row, realInterfaceForm: { ...row.realInterfaceForm, retired: false } })))).toContain("retired");
  });

  it("keeps routing rules R1 to R16, adds R17 to R19, and leaves R7 on SYS-017 only", () => {
    const routing = JSON.parse(readFileSync("data/synthetic/config/seed-routing.json", "utf8")) as { itemRules: Array<{ ruleId: string; seedTargets: string[]; kinds: string[]; scopes?: string[] }>; connectorSystems: Record<string, string> };
    const rule = (id: string) => routing.itemRules.find((candidate) => candidate.ruleId === id);
    for (let n = 1; n <= 16; n += 1) if (n !== 5 && n !== 6 && n !== 8 && n !== 9) expect(rule(`R${n}`), `R${n}`).toBeDefined();
    expect(rule("R7")?.seedTargets).toEqual(["SYS-017"]);
    expect(rule("R17")).toMatchObject({ kinds: ["reference-row"], seedTargets: ["SYS-025"] });
    expect(rule("R18")).toMatchObject({ kinds: ["interaction", "commitment", "risk"], scopes: ["network", "retail-facing"], seedTargets: ["SYS-016"] });
    expect(rule("R19")).toMatchObject({ kinds: ["commitment", "risk"], seedTargets: ["SYS-026"] });
    expect(routing.connectorSystems["CON-25"]).toBe("SYS-025");
  });

  // The seeds the earlier rules feed keep their item counts. The records seed gains only the one seeded own-G commitment of
  // data-model section 8. A count that differs from the base is an F-042 change: report it, do not change the number here.
  it("keeps the item counts of the seeds that routing rules R10 to R16 feed", () => {
    // Observed at ce3828c29ce (base with F-031). F-045's added rows in SYS-006, SYS-013 and SYS-023 (tests/support/f045-added-rows.ts) are left out.
    const base: Record<string, number> = { "SYS-006": 3619, "SYS-010": 116, "SYS-013": 56, "SYS-023": 3, "SYS-020": 18, "SYS-005": 11, "SYS-022": 4 };
    const testItemsInRecords = pack.items.filter((item) => isTestItem(item.itemId) && item.seedTargets.includes("SYS-006")).length;
    expect(testItemsInRecords).toBe(1);
    for (const [sysId, count] of Object.entries(base)) {
      const seed = seeds.find((candidate) => candidate.targetSysId === sysId)!;
      // F-030's briefing rows and F-045's rows are set aside: the counts above are the base's, F-042's own, and F-042 keeps its check.
      const found = seed.records.filter((record) => typeof record.mockSeedForm.faultFixtureId !== "string" && !isBriefingItem(record.itemId) && !isF045Item(record.itemId)).length;
      expect(found, sysId).toBe(count + (sysId === "SYS-006" ? testItemsInRecords : 0));
    }
  });

  it("finds the own-G commitment and the eight-class items by name, and counts neither", () => {
    expect(pack.items.some((item) => item.itemId === OWN_G_COMMITMENT_ID && item.kind === "hub-commitment" && item.scope === "network" && item.sensitivity === "general")).toBe(true);
    for (const sysId of TARGETS) expect(seedOf(sysId).records.some((record) => record.itemId === eightClassItemId(sysId)), sysId).toBe(true);
    for (const sysId of ["SYS-016", "SYS-026"]) expect(seedOf(sysId).records.some((record) => record.itemId === OWN_G_COMMITMENT_ID), sysId).toBe(true);
  });
});

describe("T-SEED-07 the seed content uses the pack's cast and timeline and holds nothing it must not", () => {
  const referenceRows = () => countedRecords(seedOf("SYS-025"));

  it("takes every reference row from storyline C or D, both present", () => {
    const lines = new Set(referenceRows().map((row) => row.realInterfaceForm.storyline));
    expect([...lines].sort()).toEqual(["C", "D"]);
  });

  it("gives no reference row a name the office-holder test list matches (name screening)", () => {
    const resources = loadScreeningResources();
    const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list").entries;
    const rows = referenceRows();
    for (const row of rows) expect(matchAgainstList(String(row.realInterfaceForm.name), list, resources), String(row.realInterfaceForm.name)).toBeNull();
    expectRanAtLeastOne(rows.length);
  });

  it("holds no customer, premises, metering or life-support data and no government or financial identifier", () => {
    const forbidden = /\b(customer|premises|metering|meter (?:reading|number)|NMI|life[- ]support|medical|ABN|TFN|BSB|credit card|passport)\b|\b\d{2} ?\d{3} ?\d{3} ?\d{3}\b|\b\d{3} ?\d{3} ?\d{3}\b/i;
    let checked = 0;
    for (const sysId of TARGETS) {
      for (const record of countedRecords(seedOf(sysId))) {
        expect(forbidden.test(JSON.stringify(record.realInterfaceForm)), `${sysId} ${record.itemId}`).toBe(false);
        checked += 1;
      }
    }
    expectRanAtLeastOne(checked);
  });

  it("holds no opinion value outside a mustExclude record", () => {
    let checked = 0;
    for (const sysId of ["SYS-016", "SYS-026"]) {
      for (const record of countedRecords(seedOf(sysId))) {
        if (record.sentiment) expect(record.mockSeedForm.mustExclude, `${sysId} ${record.itemId}`).toBe(true);
        checked += 1;
      }
    }
    expectRanAtLeastOne(checked);
  });
});

describe("T-SEED-08 the row keys are the record store ids of the same records in sys-006", () => {
  const recordsSeed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; mockSeedForm: Record<string, unknown> }> };
  const storeIdOf = (itemId: string): string | undefined => {
    const row = recordsSeed.records.find((record) => record.itemId === itemId)?.mockSeedForm ?? {};
    const key = Object.keys(row).find((name) => /^srih_(interaction|commitment|risk)id$/.test(name));
    return key ? String(row[key]) : undefined;
  };
  const plantIds = new Set(plants.filterPlants.map((plant) => plant.itemId));

  it("uses the sys-006 id as sourceRecordId (warehouse) and rowId (report), plants excepted", () => {
    let checked = 0;
    for (const [sysId, field] of [["SYS-016", "sourceRecordId"], ["SYS-026", "rowId"]] as const) {
      for (const record of countedRecords(seedOf(sysId)).filter((candidate) => !plantIds.has(candidate.itemId))) {
        expect(record.realInterfaceForm[field], `${sysId} ${record.itemId}`).toBe(storeIdOf(record.itemId));
        checked += 1;
      }
    }
    expectRanAtLeastOne(checked);
  });

  it("repeats the record's scope and level in the row it sends, so the real form and the seed form agree", () => {
    let checked = 0;
    for (const sysId of TARGETS) {
      for (const record of countedRecords(seedOf(sysId))) {
        expect([record.realInterfaceForm.scope, record.realInterfaceForm.sensitivity], `${sysId} ${record.itemId}`).toEqual([record.scope, record.sensitivity]);
        checked += 1;
      }
    }
    expectRanAtLeastOne(checked);
  });
});
