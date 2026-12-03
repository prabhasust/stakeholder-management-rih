// T111 (FR-028, SYN-SEED-04): every seed is at the pack's version, and the shared loader refuses one that is not.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { currentPackVersion, temporaryFolder } from "../helpers/directory-build";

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

  it("is F-007's pack version: the base 2.3.0 raised by one minor version (rule D4, DEC-F007-02)", () => {
    expect(currentPackVersion()).toBe("2.4.0");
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
