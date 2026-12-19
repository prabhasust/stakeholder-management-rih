// T-SEED-02: each of the three seeds passes F-003's mock-seed schema unchanged and the F-042 profile
// `wider-backend-seeds.schema.json` (FR-025, FR-027, SIM-DAT-10, SYN-SEED-02). The profile is checked with Ajv 2020, because
// `checkStructure` ignores some 2020 keywords. Each refusal is tested too: a seed that breaks a rule must be refused.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkStructure } from "../../data/synthetic/check-structure";
import { expectRanAtLeastOne } from "../helpers/answer-key-cases";
import { builtLocalPack } from "../helpers/built-local-pack";
import { schemaProblems } from "../helpers/documents-schemas";
import { isFixture } from "../helpers/wider-seed-counts";

const PROFILE = "specs/042-data-warehouse-database-and/contracts/wider-backend-seeds.schema.json";
const f003 = JSON.parse(readFileSync("specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json", "utf8")) as Record<string, unknown>;
const profileProblems = schemaProblems(PROFILE);
const written = (sysId: string) => JSON.parse(readFileSync(`data/synthetic/seeds/${sysId.toLowerCase()}.json`, "utf8")) as { records: Array<Record<string, unknown>> } & Record<string, unknown>;
const TARGETS = ["SYS-016", "SYS-025", "SYS-026"];
// Built once when the file loads, as the other seed tests do, so no single test pays for the pack build.
const { seeds } = builtLocalPack();

describe("T-SEED-02 the three seeds pass both schemas", () => {
  it("passes F-003's schema unchanged and the F-042 profile", () => {
    let checked = 0;
    for (const sysId of TARGETS) {
      const seed = written(sysId);
      expect(checkStructure(f003, seed), `${sysId} F-003`).toEqual([]);
      expect(profileProblems(seed), `${sysId} profile`).toEqual([]);
      checked += seed.records.length;
    }
    expectRanAtLeastOne(checked);
  });

  it("holds the seeds the generator builds now, not only the files", () => {
    for (const sysId of TARGETS) {
      const seed = JSON.parse(JSON.stringify(seeds.find((candidate) => candidate.targetSysId === sysId)));
      expect(profileProblems(seed), sysId).toEqual([]);
    }
  });

  it("refuses a Retail-facing or restricted warehouse row that is not marked mustExclude", () => {
    const seed = written("SYS-016");
    const row = seed.records.find((record) => !isFixture(record as never) && (record.scope === "retail-facing")) as Record<string, unknown>;
    expect(row).toBeDefined();
    const broken = structuredClone(seed);
    const target = broken.records.find((record) => record.itemId === row.itemId) as { mockSeedForm: Record<string, unknown> };
    target.mockSeedForm.mustExclude = false;
    expect(profileProblems(broken)).not.toEqual([]);
  });

  it("refuses a hub-wide warehouse row (A-08) and a reference row with an undeclared property", () => {
    const warehouse = written("SYS-016");
    const first = warehouse.records.find((record) => !isFixture(record as never)) as { scope: string; realInterfaceForm: Record<string, unknown> };
    first.scope = "hub-wide";
    expect(profileProblems(warehouse)).not.toEqual([]);

    const reference = written("SYS-025");
    const row = reference.records.find((record) => !isFixture(record as never)) as { realInterfaceForm: Record<string, unknown> };
    row.realInterfaceForm.extra = 1;
    expect(profileProblems(reference)).not.toEqual([]);
  });

  it("refuses a report row whose source record id is not a record store id", () => {
    const seed = written("SYS-026");
    const row = seed.records.find((record) => !isFixture(record as never) && record.sensitivity !== "restricted") as { realInterfaceForm: Record<string, unknown> };
    row.realInterfaceForm.rowId = "COM-001";
    expect(profileProblems(seed)).not.toEqual([]);
  });
});
