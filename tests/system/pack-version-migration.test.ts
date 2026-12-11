// F-033 T020 (TS-33; FR-053, SYN-VER-01, SYN-CHK-15, SIM-MCK-14, SC-010): every seed in data/synthetic/seeds/ records
// the new pack version (the next minor of the base version, 2.18.0 from 2.17.0, as T003 recorded) and was re-derived
// by script. The existing mock start-up tests and earlier suites run against the re-derived seeds in the round that
// writes the G5 pack. Written first: it fails because every seed records 2.17.0.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";

// The base merge of 11 Dec moved F-033 from 2.18.0 to the next free minor above the base (tests/helpers/pack-version.ts).
const NEW_PACK_VERSION = PACK_VERSION;
const SEEDS = "data/synthetic/seeds";
const seedNames = () => readdirSync(SEEDS).filter((name) => name.endsWith(".json"));
const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as { packVersion?: string };

describe("TS-33 the pack version is raised to the next minor (FR-053, SYN-VER-01)", () => {
  it("syn_ver_01 pack.json, the generated pack and the pack config record the new version", () => {
    expect(read("data/synthetic/config/pack.json").packVersion).toBe(NEW_PACK_VERSION);
    expect(read("data/synthetic/generated/pack.json").packVersion).toBe(NEW_PACK_VERSION);
  });

  it("syn_chk_15 every seed in data/synthetic/seeds/ records the new version", () => {
    const stale = seedNames().filter((name) => read(`${SEEDS}/${name}`).packVersion !== NEW_PACK_VERSION);
    expect(seedNames().length).toBeGreaterThan(0);
    expect(stale, "seeds still on another version").toEqual([]);
  });

  it("sim_mck_14 the seeds of the two new mocks exist and are among the re-derived set", () => {
    expect(seedNames()).toEqual(expect.arrayContaining(["sys-005.json", "sys-022.json"]));
  });
});
