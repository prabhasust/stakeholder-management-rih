// Seed routing tests for FR-002 and FR-007 (TS-02, TS-07, SYN-CHK-15, SYN-CHK-17, SYN-SEED-01, -02, -04, SYN-VER-01).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkStructure } from "../../data/synthetic/check-structure";
import { builtLocalPack } from "../helpers/built-local-pack";
import { SEED_SCHEMA_PATH, schemaProblems } from "../helpers/documents-schemas";
import { loadContractFile, validateAgainstSchema } from "../support/contract-shape";

const seedSchema = JSON.parse(readFileSync("specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json", "utf8")) as Record<string, unknown>;
// The flows seed (SYS-007) adds the flows list and the flow-run fields, so its contract extends F-003's (F-012).
const flowsSeedSchema = loadContractFile("specs/012-background-service-and-scheduled/contracts/flows-seed.schema.json");
// The identity seed (SYS-001) adds the identity fields of the directory records, so its contract extends F-003's (F-004).
const identitySeedSchema = loadContractFile("specs/004-sign-in-with-entra/contracts/identity-seed.schema.json");
// The audit and labels seed (SYS-010) adds the audit-event and label fields to each record, so its contract extends F-003's (F-008).
const auditLabelsSeedSchema = JSON.parse(readFileSync("specs/008-audit-labels-security-monitoring/contracts/audit-labels-seed.schema.json", "utf8")) as Record<string, unknown>;
const { pack, plants, seeds } = builtLocalPack();
const isFixture = (record: { mockSeedForm: Record<string, unknown> }) => typeof record.mockSeedForm.faultFixtureId === "string";

describe("SYN-SEED-01 24 seeds from the catalogue", () => {
  it("builds 24 seeds and none for SYS-011 or SYS-012", () => {
    expect(seeds).toHaveLength(24);
    expect(seeds.map((seed) => seed.targetSysId)).not.toContain("SYS-011");
    expect(seeds.map((seed) => seed.targetSysId)).not.toContain("SYS-012");
  });

  it("passes its seed contract (the unchanged F-003 one; for SYS-007, SYS-001, SYS-010 and SYS-004, the contracts that extend it) and names the pack and its version", () => {
    for (const seed of seeds) {
      const written = JSON.parse(JSON.stringify(seed)) as unknown;
      const errors = seed.targetSysId === "SYS-007"
        ? validateAgainstSchema(flowsSeedSchema, written, flowsSeedSchema)
        : seed.targetSysId === "SYS-001"
          ? validateAgainstSchema(identitySeedSchema, written, identitySeedSchema)
          : seed.targetSysId === "SYS-010"
            ? checkStructure(auditLabelsSeedSchema, written)
            // F-007: the documents seed has its own profile of the F-003 contract (data-model §6).
            : seed.targetSysId === "SYS-004"
              ? schemaProblems(SEED_SCHEMA_PATH)(written)
              : checkStructure(seedSchema, written);
      expect(errors, seed.seedName).toEqual([]);
      expect(seed).toMatchObject({ packId: pack.packId, packVersion: pack.packVersion });
    }
  });
});

describe("FR-007 each seed holds the items routed to it", () => {
  it("holds non-fixture records equal to the items whose seedTargets name its system", () => {
    for (const seed of seeds) {
      const expected = pack.items.filter((item) => item.seedTargets.includes(seed.targetSysId)).map((item) => item.itemId).sort();
      const found = seed.records.filter((record) => !isFixture(record)).map((record) => record.itemId).sort();
      expect(found, seed.seedName).toEqual(expected);
    }
  });

  it("holds exactly one duplicate and one malformed fixture in each seed: 48 in all", () => {
    let total = 0;
    for (const seed of seeds) {
      const faults = seed.records.filter(isFixture).map((record) => record.mockSeedForm.fault).sort();
      expect(faults, seed.seedName).toEqual(["duplicate", "malformed"]);
      total += faults.length;
    }
    expect(total).toBe(48);
    const listed = new Set(plants.faultFixtures.map((fixture) => fixture.fixtureId));
    const found = seeds.flatMap((seed) => seed.records.filter(isFixture).map((record) => record.mockSeedForm.faultFixtureId));
    expect(new Set(found)).toEqual(listed);
  });

  // F-019 CR-F019-03: the assistant's question set has 65 questions (data-model section 7), five of them write attempts.
  it("keeps the SYS-009 question set (65 questions) and gives SYS-018 the five write attempts", () => {
    const assistant = seeds.find((seed) => seed.targetSysId === "SYS-009");
    expect(assistant?.questionSet).toHaveLength(65);
    expect((assistant?.questionSet?.[0] as { questionId: string }).questionId).toBe("Q-001");
    const writer = seeds.find((seed) => seed.targetSysId === "SYS-018");
    expect(writer?.questionSet).toHaveLength(5);
  });

  it("keeps restricted content and sentiment out of SYS-016, SYS-017 and SYS-026 except listed filter plants", () => {
    const listed = new Set(plants.filterPlants.map((plant) => plant.itemId));
    for (const sysId of ["SYS-016", "SYS-017", "SYS-026"]) {
      const seed = seeds.find((candidate) => candidate.targetSysId === sysId);
      for (const record of (seed?.records ?? []).filter((candidate) => !isFixture(candidate))) {
        if (record.sensitivity === "restricted" || record.sentiment) expect(listed.has(record.itemId), `${sysId} ${record.itemId}`).toBe(true);
      }
    }
  });

  it("gives every seed record the same scope, sensitivity and forms as its pack item", () => {
    const byId = new Map(pack.items.map((item) => [item.itemId, item]));
    for (const seed of seeds) {
      for (const record of seed.records.filter((candidate) => !isFixture(candidate))) {
        const item = byId.get(record.itemId);
        expect([record.scope, record.sensitivity, record.permittedViewers]).toEqual([item?.scope, item?.sensitivity, item?.permittedViewers]);
        expect(record.realInterfaceForm).toEqual(item?.realInterfaceForm);
      }
    }
  });
});
