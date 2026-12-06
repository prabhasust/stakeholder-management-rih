// T028 (T-GEN-04, T-GEN-05; FR-023, FR-024, FS-DM-07, NFR-SEC-D07, SIM-DAT-01 to -03, SIM-DAT-09, SIM-MCK-14,
// SYN-SEED-01, SYN-SEED-04): the regenerated pack is at 2.4.0 in every seed, the records seed holds the seven access
// setting rows, every mock's seed loader accepts its seed, F-003's safety checks pass and generation is repeatable.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPackFiles } from "../../data/synthetic/generate-pack";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { HELD_AT_REVIEWED_VERSION } from "../../data/synthetic/held-seeds";
import { PACK_CONFIG } from "../helpers/directory-build";
import { identitySeedIsReviewed, REAL_IDENTITY_SEED, SKIPPED_UNTIL_REVIEWED } from "../helpers/real-identity-seed";

// F-006 wrote this at 2.4.0; F-009 and F-013 both raise the pack to 2.5.0 (F-009 plan.md; F-013 GEN-010), and F-014 to
// 2.6.0 (DEC-F014-06), and F-017 to 2.7.0 (DEC-F017-14). Every seed must follow.
const NEW_PACK_VERSION = "2.8.0"; // F-016 (DEC-F016-06)
const SEEDS = "data/synthetic/seeds";
const ACCESS_KEYS = [
  "identity.hubGroupRoles", "identity.hubGroupScopes", "identity.hubGroupClearances", "access.ringFencedScopes",
  "access.hiddenFields", "access.columnProfileRoles", "access.sensitivityLevels",
];

// The 24 mock seeds. F-009's sys-001-changes.json sits beside them; its version is checked by f009-pack.test.ts.
const seedNames = () => mockSeedFileNames(SEEDS);
const seedOf = (name: string) => JSON.parse(readFileSync(join(SEEDS, name), "utf8")) as MockSeed;

/** The seeds left at another version, named, so a failure says which file. A held identity seed is expected at its held version. */
const seedsNotAt = (version: string, seeds: Array<{ name: string; packVersion: string }>) =>
  seeds.filter((seed) => seed.packVersion !== (HELD_AT_REVIEWED_VERSION[seed.name.replace(/\.json$/, "")] ?? version)).map((seed) => seed.name);

describe("T-GEN-04 pack version 2.5.0 (F-006 FR-023, raised by F-009)", () => {
  it("is the version of pack.json and of all 24 seeds", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string };
    expect(pack.packVersion).toBe(NEW_PACK_VERSION);
    expect(seedNames()).toHaveLength(24);
    expect(seedsNotAt(NEW_PACK_VERSION, seedNames().map((name) => ({ name, packVersion: seedOf(name).packVersion })))).toEqual([]);
  });

  it("names a seed left at an older version", () => {
    expect(seedsNotAt(NEW_PACK_VERSION, [{ name: "sys-002.json", packVersion: "2.3.0" }])).toEqual(["sys-002.json"]);
  });
});

describe("T-GEN-04 the seven access setting rows in the records seed", () => {
  const settingRows = () => seedOf("sys-006.json").records
    .filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_settings" && ACCESS_KEYS.includes(String(record.mockSeedForm.srih_key)));

  it("holds each of the seven keys once, each value valid against the settings schema and marked placeholder", () => {
    const rows = settingRows();
    expect(rows.map((row) => row.mockSeedForm.srih_key).sort()).toEqual([...ACCESS_KEYS].sort());
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    ajv.addSchema(JSON.parse(readFileSync("specs/006-access-model/contracts/access-settings.schema.json", "utf8")) as object);
    for (const row of rows) {
      const key = String(row.mockSeedForm.srih_key);
      const validate = ajv.getSchema(`srih:access/settings#/properties/${key}`);
      expect(validate, key).toBeDefined();
      expect(validate!(JSON.parse(String(row.mockSeedForm.srih_value))), `${key} ${JSON.stringify(validate!.errors?.slice(0, 2))}`).toBe(true);
      expect(String(row.mockSeedForm.srih_description), key).toMatch(/placeholder: true/);
      expect(row.scope, key).toBe("hub-wide");
      expect(row.sensitivity, key).toBe("general");
    }
  });
});

describe("T-GEN-04 every mock's seed loader accepts its seed", () => {
  // The identity seed carries a generation id, so the loader also asks for a person's review of exactly that
  // generation (F-004 FR-033). A regeneration leaves it pending until the coordinator records the review (pr feedback
  // 1 item D), so that one seed is loaded only once it is reviewed; the 23 others are loaded every run.
  const identitySeedName = REAL_IDENTITY_SEED.split("/").pop()!.replace(/\.json$/, "");

  it("loads each of the 23 seeds other than the identity seed through the shared loader", () => {
    const others = seedNames().map((name) => name.replace(/\.json$/, "")).filter((name) => name !== identitySeedName);
    expect(others).toHaveLength(23);
    for (const seedName of others) expect(() => loadMockSeed(seedName), seedName).not.toThrow();
  });

  it.skipIf(!identitySeedIsReviewed())(`loads the identity seed through the shared loader (${SKIPPED_UNTIL_REVIEWED})`, () => {
    expect(() => loadMockSeed(identitySeedName)).not.toThrow();
  });
});

describe("T-GEN-04 F-003's safety checks pass on the new data (FR-024)", () => {
  it("finds only invented people, simulation domains, simulated markings and no prohibited field", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as Parameters<typeof validatePackSafety>[0];
    const texts = [
      readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8"),
      readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8"),
      ...seedNames().map((name) => readFileSync(join(SEEDS, name), "utf8")),
    ];
    const result = validatePackSafety({ ...pack, texts });
    expect(result.reasons).toEqual([]);
    expect(result.isSafe).toBe(true);
  });
});

describe("T-GEN-05 a second generation is byte-identical", () => {
  it("gives the same seeds and answer key twice", () => {
    const first = buildPackFiles({ fixedSeed: "2026-12-01", configPath: PACK_CONFIG });
    const second = buildPackFiles({ fixedSeed: "2026-12-01", configPath: PACK_CONFIG });
    expect(second.seeds).toEqual(first.seeds);
    expect(second.answerKeyText).toBe(first.answerKeyText);
    expect(JSON.stringify(second.access)).toBe(JSON.stringify(first.access));
  }, 120_000);
});
