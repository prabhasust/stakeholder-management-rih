// T111 (FR-028, SYN-SEED-04): every seed is at the pack's version, and the shared loader refuses one that is not.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { currentPackVersion, temporaryFolder } from "../helpers/directory-build";
import { PACK_VERSION } from "../helpers/pack-version";

/**
 * The pack version after F-019's merge (code gate decision 1 item 3; CR-F019-06): F-014 took 2.6.0, F-017 2.7.0 and
 * F-019 2.8.0. F-028 takes the next minor version (DEC-F028-01); tests/helpers/pack-version.ts works it out from the
 * base, so no test writes the new version as a literal.
 */
const EXPECTED_PACK_VERSION = PACK_VERSION;

describe("pack version of every seed", () => {
  it("is the version in the pack configuration, for every seed under data/synthetic/seeds/", () => {
    // The seeds are listed when the test runs, so a seed added or removed later is still checked (F-007 T019, T-SEED-06).
    const names = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(names.length).toBeGreaterThanOrEqual(1);
    for (const name of names) {
      const seed = JSON.parse(readFileSync(join("data/synthetic/seeds", name), "utf8")) as { packVersion: string };
      expect(seed.packVersion, name).toBe(currentPackVersion());
    }
  });

  // T-SEED-05 (F-040 T042): F-040 adds the messaging seed (sys-020), so there are 25 seed files and each one is raised.
  it("T-SEED-05 records the pack version in all 25 seed files, the messaging seed among them", () => {
    const names = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(names).toHaveLength(25);
    expect(names).toContain("sys-020.json");
    for (const name of names) {
      const seed = JSON.parse(readFileSync(join("data/synthetic/seeds", name), "utf8")) as { packVersion: string };
      expect(seed.packVersion, name).toBe(PACK_VERSION);
    }
  });

  // F-007 raised 2.3.0 to 2.4.0 (rule D4, DEC-F007-02); F-009 and F-013 each raise it one more minor version to the
  // same 2.5.0 (F-009 plan.md; F-013 GEN-010, CR-F013-03), so after their merge it is one shared 2.5.0.
  // F-014 raises it to 2.6.0 (DEC-F014-06), F-017 by one more minor version to 2.7.0 (DEC-F017-14; code gate
  // decision 1 item 1), and F-019 to 2.8.0 (code gate decision 1 item 3; CR-F019-06). F-016 takes the next minor after F-051's.
  it("is the next minor version of the base (rule D4, CR-F019-06, DEC-F028-01)", () => {
    expect(currentPackVersion()).toBe(EXPECTED_PACK_VERSION);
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
