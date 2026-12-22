// T-SEED-04, T-SEED-06, T-SEED-07 (F-039 FR-030, FR-033; SYN-CHK-15, SYN-CHK-18, SYN-SEED-05): every seed item comes from the
// pack, the seeds are made by the script and not by hand, two builds agree, and no other seed changes.
import "../support/offline-setup";
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { reconcileCatalogueSeeds } from "../../data/synthetic/reconcile-seeds";
import { buildLocalPack } from "../../data/synthetic/generate-pack";
import { F039_SEEDS, F039_SEEDS_BEFORE_FIXTURE, f039OtherSeedState } from "../helpers/f039-seed-fingerprints";
import { builtLocalPack } from "../helpers/built-local-pack";
import type { SeedState } from "../helpers/seed-fingerprints";

const KINDS = ["dynamics-account", "dynamics-contact", "power-app-call", "portal-submission"];
const built = builtLocalPack();
const packItemIds = new Set(built.pack.items.map((item) => item.itemId));
const seedRecordsOf = (name: string) =>
  (JSON.parse(readFileSync(`data/synthetic/seeds/${name}`, "utf8")) as { records: Array<{ itemId: string; kind?: string; realInterfaceForm: Record<string, unknown>; mockSeedForm: Record<string, unknown> }> }).records;

describe("t_seed_04 every item is in the pack or is a listed fixture, in two forms that agree", () => {
  it("has a pack item for every seed item, and the pack holds no item of these kinds that no seed has", () => {
    const seedItemIds = F039_SEEDS.flatMap(seedRecordsOf).filter((record) => !record.itemId.startsWith("FAULT-")).map((record) => record.itemId);
    expect(seedItemIds).toHaveLength(100);
    for (const itemId of seedItemIds) expect(packItemIds.has(itemId), itemId).toBe(true);
    const packItemsOfKind = built.pack.items.filter((item) => KINDS.includes(item.kind)).map((item) => item.itemId);
    expect([...packItemsOfKind].sort()).toEqual([...seedItemIds].sort());
  });

  it("routes each new kind to its one seed (R17 to R20)", () => {
    const routed = Object.fromEntries(KINDS.map((kind) => [kind, [...new Set(built.pack.items.filter((item) => item.kind === kind).flatMap((item) => item.seedTargets))]]));
    expect(routed).toEqual({
      "dynamics-account": ["SYS-015"], "dynamics-contact": ["SYS-015"], "power-app-call": ["SYS-024"], "portal-submission": ["SYS-019"],
    });
  });

  it("holds the same id, access fields and content in the pack item and in the seed item", () => {
    for (const fileName of F039_SEEDS) {
      for (const record of seedRecordsOf(fileName).filter((candidate) => !candidate.itemId.startsWith("FAULT-"))) {
        const item = built.pack.items.find((candidate) => candidate.itemId === record.itemId);
        expect(record.realInterfaceForm, record.itemId).toEqual(item?.realInterfaceForm);
        expect(record.mockSeedForm, record.itemId).toEqual(item?.mockSeedForm);
      }
    }
  });
});

describe("t_seed_06 the seeds are made by the script, never by hand", () => {
  function reconcileWithEdit(fileName: string, edit: (text: string) => string): string[] {
    const folder = mkdtempSync(join(tmpdir(), "f039-seeds-"));
    const paths = F039_SEEDS.map((name) => {
      const target = join(folder, name);
      copyFileSync(`data/synthetic/seeds/${name}`, target);
      return target;
    });
    const edited = join(folder, fileName);
    writeFileSync(edited, edit(readFileSync(edited, "utf8")));
    return reconcileCatalogueSeeds("governance/semantics/integration-catalogue.yaml", paths).mismatchedTargets;
  }

  it("accepts the three seeds as the script wrote them", () => {
    const paths = F039_SEEDS.map((name) => `data/synthetic/seeds/${name}`);
    expect(reconcileCatalogueSeeds("governance/semantics/integration-catalogue.yaml", paths).mismatchedTargets).toEqual([]);
  });

  it.each([
    ["sys-015.json", "Dynamics 365", (text: string) => text.replace(/"fullname":"[^"]*"/, '"fullname":"Edited By Hand"')],
    ["sys-019.json", "portal site", (text: string) => text.replace(/"srih_submissiontext":"[^"]*"/, '"srih_submissiontext":"Edited by hand"')],
    ["sys-024.json", "Power App", (text: string) => text.replace(/"actionId":"[^"]*"/, '"actionId":"edited-by-hand"')],
  ])("reports a hand edit of %s (%s) as not matching the pack build", (fileName, _label, edit) => {
    const mismatched = reconcileWithEdit(fileName, edit);
    expect(mismatched).toContain(fileName.replace(".json", "").toUpperCase());
  });

  it("gives byte-identical seeds from two builds with the same seed and settings", () => {
    const again = buildLocalPack({ fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" });
    for (const name of ["sys-015", "sys-019", "sys-024"]) {
      const first = built.seeds.find((seed) => seed.seedName === name);
      const second = again.seeds.find((seed) => seed.seedName === name);
      expect(JSON.stringify(second)).toBe(JSON.stringify(first));
    }
    // Why 120 s: this builds the whole pack a second time, which passes the 5 s default under load (as relationship-budgets does).
  }, 120_000);
});

describe("t_seed_07 nothing else changes", () => {
  // The pinned hashes in this fixture were re-recorded from the merged base (39aace2a92) on 19 Dec after the merges
  // chore/sdd-factory-setup -> sdd/F-039 renumbered the review records (GEN-037, GEN-009-R27), which changed
  // sys-001.json and sys-001-changes.json; the base's own later edits also changed sys-006, -008, -016, -025, -026
  // and the V-UNVERIFIED-AT-T volume (3 -> 17). F-039 does not own these files; their content equals the base's.
  // F-030 (pack 2.35.0), merged after F-039, re-recorded this fixture once after its last regeneration: F-030 changes sys-006,
  // -008, -009, -016, -021 and -026 (its briefing rows), the V-UNVERIFIED-AT-T volume (17 -> 19), and the review ids in sys-001 and
  // sys-001-changes (GEN-038, GEN-009-R28). F-039's own seeds are not in this fixture and are unchanged.
  // F-032 (pack 2.36.0), merged after F-039, re-recorded this fixture once after the merge: only the review ids in sys-001 and
  // sys-001-changes moved (GEN-038, GEN-009-R28). No other seed or volume moved.
  // F-032, merged with the base after F-030 (F-032 renumbered to pack 2.36.0): the driver wrote the seed records GEN-039 and
  // GEN-009-R29, so sys-001 and sys-001-changes were re-recorded (their generation and review ids only); no other file or volume moved.
  // F-029 (pack 2.38.0) re-records sys-009 (its five added questions) and sys-018 (its 20 CON-18 items); F-039 does not own them.
  const before = JSON.parse(readFileSync(F039_SEEDS_BEFORE_FIXTURE, "utf8")) as SeedState;

  // F-045 merged after F-039 and changed these six seeds (policy watch settings, review records and feeds). F-039 does not own
  // them, so they are set aside here by name; every other seed is still compared byte for byte (F-045 T-SEED, pr feedback 3).
  const SET_ASIDE_FOR_F045 = ["sys-001.json", "sys-001-changes.json", "sys-006.json", "sys-008.json", "sys-013.json", "sys-023.json"];
  const withoutF045 = (state: SeedState): SeedState => ({
    ...state,
    seeds: Object.fromEntries(Object.entries(state.seeds).filter(([name]) => !SET_ASIDE_FOR_F045.includes(name))),
  });

  it("leaves the other 22 seed files and the SYN section 9 volumes as they were, once packVersion is left out", () => {
    expect(Object.keys(before.seeds)).toHaveLength(22);
    expect(withoutF045(f039OtherSeedState())).toEqual(withoutF045(before));
  });

  it("puts no item of the four new kinds in any other seed", () => {
    for (const fileName of Object.keys(before.seeds)) {
      const text = readFileSync(`data/synthetic/seeds/${fileName}`, "utf8");
      for (const kind of KINDS) expect(text.includes(`"kind":"${kind}"`), `${fileName} ${kind}`).toBe(false);
    }
  });
});
