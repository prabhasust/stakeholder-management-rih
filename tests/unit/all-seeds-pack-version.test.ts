// T-SEED-06 (F-019 T007; FR-031, SYN-SEED-04): every seed file records the pack version F-019 moves to, so no mock
// starts on a seed of another version. The files are listed when the test runs, so a seed added later is checked too.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const NEW_PACK_VERSION = "2.6.0";
const SEEDS = "data/synthetic/seeds";

describe("T-SEED-06 every seed records the new pack version", () => {
  it("the pack itself is at the new version", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string };
    expect(pack.packVersion).toBe(NEW_PACK_VERSION);
  });

  const seedFiles = readdirSync(SEEDS).filter((name) => name.endsWith(".json")).sort();

  it("finds the seed files", () => {
    expect(seedFiles.length).toBeGreaterThanOrEqual(25);
  });

  it.each(seedFiles)("%s records the new pack version", (name) => {
    const seed = JSON.parse(readFileSync(`${SEEDS}/${name}`, "utf8")) as { packVersion?: string };
    expect(seed.packVersion).toBe(NEW_PACK_VERSION);
  });
});
