// T016: every seed still reconciles with the pack, and only the flows seed holds flow runs
// (FR-018, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-PRN-09, SIM-DAT-04, DEC-F012-04, TS-37).
// The pack version and the counts are read from the pack and its configuration, not fixed here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isFaultFixture, itemsForTarget, reconcileSeedWithPack } from "../../data/synthetic/derive-seeds";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import { deriveOutlookSeedRecords, isOutlookTarget, loadOutlookSeedContext } from "../../data/synthetic/mail-calendar-forms";
import { buildPackFiles } from "../../data/synthetic/generate-pack";
import type { MockSeed } from "../../data/synthetic/seed-access";
import type { SyntheticDataPack } from "../../data/synthetic/types";

const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as SyntheticDataPack;
// Mock seeds only: F-009's sys-001-changes.json holds no pack item, so it has nothing to reconcile.
const seedFiles = mockSeedFileNames("data/synthetic/seeds");
const readSeed = (name: string): MockSeed => JSON.parse(readFileSync(`data/synthetic/seeds/${name}`, "utf8")) as MockSeed;

const config = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string };
const flowRunItems = pack.items.filter((item) => item.kind === "flow-run");
// Every seed holds its two fault fixtures inside its records (F-048 FR-007).
const FIXTURES_PER_SEED = 2;

describe("seed reconciliation with the pack", () => {
  it("passes for every seed, using the items for its target", () => {
    expect(seedFiles).toHaveLength(24);
    for (const name of seedFiles) {
      const seed = readSeed(name);
      expect(reconcileSeedWithPack(pack, seed), `${name} must reconcile`).toBe(true);
    }
  });

  it("gives the flows target only flow-run items and every other target none", () => {
    const flowsItems = itemsForTarget("SYS-007", pack.items);
    expect(flowsItems.every((item) => item.kind === "flow-run")).toBe(true);
    // The ordinary runs and the one access plant, PLANT-ACCESS-017, are all the flow-run items there are.
    expect(flowsItems).toHaveLength(flowRunItems.length);
    expect(flowsItems.filter((item) => item.accessPlant === true).map((item) => item.itemId)).toEqual(["PLANT-ACCESS-017"]);
    expect(itemsForTarget("SYS-006", pack.items).some((item) => item.kind === "flow-run")).toBe(false);
    const otherSeed = readSeed("sys-006.json");
    expect(otherSeed.records.filter((record) => !isFaultFixture(record))).toHaveLength(itemsForTarget("SYS-006", pack.items).length);
  });

  it("makes the real interface form equal the mock seed form for each flow run", () => {
    for (const record of readSeed("sys-007.json").records.filter((candidate) => !isFaultFixture(candidate))) {
      expect(record.realInterfaceForm).toEqual(record.mockSeedForm);
    }
  });

  it("gives byte-identical files when built twice", () => {
    const options = { fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" };
    const first = buildPackFiles(options);
    const second = buildPackFiles(options);
    expect(second.seeds).toEqual(first.seeds);
    expect(second.answerKeyText).toBe(first.answerKeyText);
    // Two whole builds: F-024's 700 items made the default five seconds too tight.
  }, 60_000);

  it("holds no flow-run item in any seed other than the flows seed, and no more records than the pack routes there", () => {
    for (const name of seedFiles.filter((fileName) => fileName !== "sys-007.json")) {
      const seed = readSeed(name);
      const routed = itemsForTarget(seed.targetSysId, pack.items);
      // F-017: the mail and calendar seeds hold one copy of each routed message or meeting per owner, so their count
      // is the copies the routed items give (mail-calendar-forms.ts), still with two fixtures.
      // F-040: the messaging seed holds one record for each routed message and none for the records they are about.
      let expected = isOutlookTarget(seed.targetSysId)
        ? deriveOutlookSeedRecords(seed.targetSysId, routed, loadOutlookSeedContext()).length
        : routed.length;
      if (name === "sys-020.json") expected = routed.filter((item) => item.kind === "hub-event-message").length;
      // F-027: the reports seed (SYS-008) holds the report rows built from the records seed, so it holds more than it is routed.
      if (seed.targetSysId === "SYS-008") expect(seed.records.length, name).toBeGreaterThanOrEqual(expected + FIXTURES_PER_SEED);
      else expect(seed.records, name).toHaveLength(expected + FIXTURES_PER_SEED);
      // The audit and labels seed (SYS-010) marks its own records with a kind and an access mark (F-008); a flow run is never among them.
      expect(seed.records.some((record) => record.kind === "flow-run" || (name !== "sys-010.json" && record.accessPlant !== undefined)), name).toBe(false);
      expect(routed.some((item) => item.kind === "flow-run"), name).toBe(false);
    }
  });

  it("carries the pack version from the pack configuration in every seed", () => {
    expect(pack.packVersion).toBe(config.packVersion);
    for (const name of seedFiles) expect(readSeed(name).packVersion, name).toBe(config.packVersion);
  });
});
