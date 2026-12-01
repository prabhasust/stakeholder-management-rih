// T016: every seed still reconciles with the pack, and only the flows seed changed its records
// (FR-018, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-PRN-09, SIM-DAT-04, DEC-F012-04, TS-37).
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hashCanonicalJson } from "../../data/synthetic/canonical-json";
import { itemsForTarget, reconcileSeedWithPack } from "../../data/synthetic/derive-seeds";
import { buildPackFiles } from "../../data/synthetic/generate-pack";
import type { MockSeed } from "../../data/synthetic/seed-access";
import type { SyntheticDataPack } from "../../data/synthetic/types";

const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as SyntheticDataPack;
const seedFiles = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
const readSeed = (name: string): MockSeed => JSON.parse(readFileSync(`data/synthetic/seeds/${name}`, "utf8")) as MockSeed;

// The hash of the 18 records every seed held before F-012 (measured before the generator changed).
const RECORDS_BEFORE_F012 = "411f16274c84bb1d9c231f5f6b6a4b34c3acf8004c80b25674fd07a145a9bfd9";

describe("seed reconciliation with the pack", () => {
  it("passes for every seed, using the items for its target", () => {
    expect(seedFiles).toHaveLength(24);
    for (const name of seedFiles) {
      const seed = readSeed(name);
      expect(reconcileSeedWithPack(pack, seed), `${name} must reconcile`).toBe(true);
    }
  });

  it("gives the flows target only flow-run items and every other target none", () => {
    expect(itemsForTarget("SYS-007", pack.items).every((item) => item.kind === "flow-run")).toBe(true);
    expect(itemsForTarget("SYS-007", pack.items)).toHaveLength(6);
    expect(itemsForTarget("SYS-006", pack.items).some((item) => item.kind === "flow-run")).toBe(false);
    expect(itemsForTarget("SYS-006", pack.items)).toHaveLength(18);
  });

  it("makes the real interface form equal the mock seed form for each flows item", () => {
    for (const record of readSeed("sys-007.json").records) {
      expect(record.realInterfaceForm).toEqual(record.mockSeedForm);
    }
  });

  it("gives byte-identical files when built twice", () => {
    const options = { fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" };
    const first = buildPackFiles(options);
    const second = buildPackFiles(options);
    expect(second.seeds).toEqual(first.seeds);
    expect(second.faultsYaml).toBe(first.faultsYaml);
    expect(second.answerKeyText).toBe(first.answerKeyText);
  });

  it("leaves every other seed's records unchanged from before F-012", () => {
    for (const name of seedFiles.filter((fileName) => fileName !== "sys-007.json")) {
      const seed = readSeed(name);
      expect(seed.records, name).toHaveLength(18);
      expect(hashCanonicalJson(seed.records), name).toBe(RECORDS_BEFORE_F012);
    }
  });

  it("carries pack version 1.1.0 in every seed", () => {
    expect(pack.packVersion).toBe("1.1.0");
    for (const name of seedFiles) expect(readSeed(name).packVersion, name).toBe("1.1.0");
  });
});
