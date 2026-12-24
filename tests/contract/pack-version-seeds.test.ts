// F-032 T031 (T-MCK-18; FR-038, SYN-SEED-04, SIM-MCK-14): the pack version is the minor step above the base, all 25 seed
// files record it, and every seeded mock's seed loads from its re-derived file.
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reconcileCatalogueSeeds } from "../../data/synthetic/reconcile-seeds";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { BASE_PACK_VERSION, PACK_VERSION, nextMinorVersion } from "../helpers/pack-version";
import { readJson } from "../support/teams-seed-files";

const SEEDS_FOLDER = "data/synthetic/seeds";
const seedFiles = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json")).sort();

describe("T-MCK-18 pack version", () => {
  it("is the minor step above the base: 2.31.0 gives 2.32.0", () => {
    expect(nextMinorVersion(BASE_PACK_VERSION)).toBe(PACK_VERSION);
    // F-032 took 2.36.0 and F-045 2.37.0; F-029, merged with the base after them, renumbered to 2.38.0 at merge-step.
    expect(PACK_VERSION).toBe("2.38.0");
  });

  it("is the version in the pack configuration and the generated pack", () => {
    expect(readJson<{ packVersion: string }>("data/synthetic/config/pack.json").packVersion).toBe(PACK_VERSION);
    expect(readJson<{ packVersion: string }>("data/synthetic/generated/pack.json").packVersion).toBe(PACK_VERSION);
  });

  it("is recorded by all 25 files in data/synthetic/seeds/", () => {
    expect(seedFiles).toHaveLength(25);
    for (const name of seedFiles) {
      expect(readJson<{ packVersion: string }>(`${SEEDS_FOLDER}/${name}`).packVersion, name).toBe(PACK_VERSION);
    }
  });
});

describe("T-MCK-18 every mock starts from its re-derived seed", () => {
  const seedNames = seedFiles.map((name) => name.replace(/\.json$/, "")).filter((name) => name !== "sys-001-changes");

  // The identity seed (sys-001) also needs a person's recorded review of its generation (F-004 FR-033), which this test does
  // not judge; its version is checked in the 25-file test above.
  it("loads each of the other 23 seeds, which refuses any seed whose version is not the pack's", () => {
    expect(seedNames).toHaveLength(24);
    for (const name of seedNames.filter((candidate) => candidate !== "sys-001")) {
      expect(() => loadMockSeed(name, { expectedPackVersion: PACK_VERSION }), name).not.toThrow();
    }
  });

  it("reconciles every seed with the catalogue and the generated pack", () => {
    const result = reconcileCatalogueSeeds("governance/semantics/integration-catalogue.yaml", seedFiles.filter((name) => name !== "sys-001-changes.json").map((name) => `${SEEDS_FOLDER}/${name}`));
    expect(result.mismatchedTargets).toEqual([]);
    expect(result.missingTargets).toEqual([]);
  });
});
