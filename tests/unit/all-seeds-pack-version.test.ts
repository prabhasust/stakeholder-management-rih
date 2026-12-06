// T111 (FR-028, SYN-SEED-04): every seed is at the pack's version, and the shared loader refuses one that is not.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { currentPackVersion, temporaryFolder } from "../helpers/directory-build";
import { expectedSeedVersion } from "../helpers/pack-config";

/**
 * F-017's pack version (code gate decision 1 item 1): the next minor after F-014's 2.6.0. A literal, as F-014 does, so
 * the test does not depend on which branch it runs on (code gate decision 2, pr feedback 2). This branch stays at 2.5.0
 * until the rebase on the merged F-014, so this case fails here until then, as the code gate accepted.
 */
const F017_PACK_VERSION = "2.8.0"; // F-016 raised F-017's 2.7.0 by one more minor version (DEC-F016-06)

describe("pack version of every seed", () => {
  it("is the version in the pack configuration, for every seed under data/synthetic/seeds/", () => {
    // The seeds are listed when the test runs, so a seed added or removed later is still checked (F-007 T019, T-SEED-06).
    const names = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(names.length).toBeGreaterThanOrEqual(1);
    for (const name of names) {
      const seed = JSON.parse(readFileSync(join("data/synthetic/seeds", name), "utf8")) as { packVersion: string };
      // The two identity seeds are held at their reviewed version (data/synthetic/held-seeds.ts).
      expect(seed.packVersion, name).toBe(expectedSeedVersion(name));
    }
  });

  // F-007 raised 2.3.0 to 2.4.0 (rule D4, DEC-F007-02); F-009 and F-013 each raise it one more minor version to the
  // same 2.5.0 (F-009 plan.md; F-013 GEN-010, CR-F013-03), so after their merge it is one shared 2.5.0.
  // F-014 raises it to 2.6.0 (DEC-F014-06), and F-017 by one more minor version to 2.7.0 (DEC-F017-14; code gate
  // decision 1 item 1).
  it("is F-016's pack version 2.8.0, one minor above F-017's 2.7.0 (rule D4, DEC-F017-14, DEC-F016-06)", () => {
    expect(currentPackVersion()).toBe(F017_PACK_VERSION);
  });

  it("is the version in the generated pack", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { packVersion: string };
    expect(pack.packVersion).toBe(currentPackVersion());
  });

  it("makes the shared loader refuse a seed of another pack version, and load one of the right version", () => {
    const folder = temporaryFolder();
    const seedsFolder = join(folder, "seeds");
    mkdirSync(seedsFolder);
    const seed = (packVersion: string) => JSON.stringify({ seedName: "sys-002", marker: "SIMULATED DATA", packVersion, records: [{ itemId: "ITEM-1" }] });
    writeFileSync(join(seedsFolder, "sys-002.json"), seed("0.0.1"));
    expect(() => loadMockSeed("sys-002", { seedsFolder })).toThrow(/pack version/);
    writeFileSync(join(seedsFolder, "sys-002.json"), seed(currentPackVersion()));
    expect(loadMockSeed("sys-002", { seedsFolder }).packVersion).toBe(currentPackVersion());
  });
});
