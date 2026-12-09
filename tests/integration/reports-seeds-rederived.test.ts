// F-027 T009 (T-SEED-06; FR-046, SYN-SEED-04, SYN-SEED-06, SYN-CHK-19): every seed in `data/synthetic/seeds/`, listed at
// run time, records the new pack version and equals a fresh derivation. Adding the reports rows changes the records
// seed's text (the FILTER-014 marker), so every other seed is checked too, not only `sys-008`.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { builtLocalPack } from "../helpers/built-local-pack";
import { packConfig } from "../support/reports-pack-files";

const FOLDER = "data/synthetic/seeds";

describe("T-SEED-06: every seed carries the new version and is what a fresh build gives", () => {
  const files = mockSeedFileNames(FOLDER);

  it("lists the seeds at run time and finds some", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("records the pack's version in each file", () => {
    for (const name of files) expect(JSON.parse(readFileSync(`${FOLDER}/${name}`, "utf8")).packVersion, name).toBe(packConfig().packVersion);
  });

  // The identity seed's generationId comes from the on-disk generation log (GEN-022 after this feature's regeneration);
  // a fresh in-memory build has no log and says GEN-001. It is not seed content, so it is left out of the comparison.
  const withoutGenerationId = (seed: MockSeed) => canonicalJson({ ...seed, generationId: undefined });

  it("equals a fresh derivation, byte for byte once canonical", () => {
    const fresh = new Map(builtLocalPack().seeds.map((seed: MockSeed) => [`${seed.seedName}.json`, withoutGenerationId(seed)]));
    expect(files.length).toBe(fresh.size);
    for (const name of files) expect(withoutGenerationId(JSON.parse(readFileSync(`${FOLDER}/${name}`, "utf8"))), name).toBe(fresh.get(name));
  });
});
