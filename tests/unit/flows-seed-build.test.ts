// T014: the flows seed is built by script from the pack, never by hand (FR-017, SYN-SEED-01, SYN-SEED-04, T-16, TS-34).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hashCanonicalJson } from "../../data/synthetic/canonical-json";
import { reconcileSeedWithPack } from "../../data/synthetic/derive-seeds";
import { buildPackFiles } from "../../data/synthetic/generate-pack";
import type { MockSeed } from "../../data/synthetic/seed-access";
import type { SyntheticDataPack } from "../../data/synthetic/types";

const options = { fixedSeed: "2026-12-01", configPath: "data/synthetic/config/pack.json" };
const committedSeed = JSON.parse(readFileSync("data/synthetic/seeds/sys-007.json", "utf8")) as MockSeed;

describe("flows seed build", () => {
  it("builds sys-007.json carrying the pack version", () => {
    const built = buildPackFiles(options);
    const seedText = built.seeds.find((seed) => seed.fileName === "sys-007.json")?.text;
    expect(seedText).toBeDefined();
    const seed = JSON.parse(seedText as string) as MockSeed;
    expect(seed.packVersion).toBe(built.pack.packVersion);
    // The version the pack configuration names, not a number fixed here.
    const config = JSON.parse(readFileSync(options.configPath, "utf8")) as { packVersion: string };
    expect(seed.packVersion).toBe(config.packVersion);
  });

  it("matches the committed seed exactly, so a hand edit has a different hash from a rebuild", () => {
    const built = buildPackFiles(options);
    const rebuilt = JSON.parse(built.seeds.find((seed) => seed.fileName === "sys-007.json")?.text as string) as MockSeed;
    expect(hashCanonicalJson(committedSeed)).toBe(hashCanonicalJson(rebuilt));

    const handEdited = structuredClone(committedSeed);
    handEdited.records[0].startOffsetMinutes = (handEdited.records[0].startOffsetMinutes ?? 0) + 1;
    expect(hashCanonicalJson(handEdited)).not.toBe(hashCanonicalJson(rebuilt));
  });

  it("refuses a seed whose pack version differs from the pack", () => {
    // The pack as written to disk, with keys in canonical order like the seed.
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as SyntheticDataPack;
    const stale = { ...committedSeed, packVersion: "1.0.0" };
    expect(reconcileSeedWithPack(pack, committedSeed)).toBe(true);
    expect(reconcileSeedWithPack(pack, stale)).toBe(false);
  });
});
