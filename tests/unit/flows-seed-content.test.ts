// T015: what the flows seed holds (FR-017, SYN-SEED-02, SYN-CHK-19, spec P-02, SC-007, TS-35).
// The seed follows the rule of every seed (F-048 FR-007): its two fault fixtures sit inside its records.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";

type SeedRecord = Record<string, unknown> & { itemId: string; realInterfaceForm: Record<string, unknown>; mockSeedForm: Record<string, unknown> };

interface FlowSeed {
  records: SeedRecord[];
  flows: Array<{ flowName: string }>;
}

const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-007.json", "utf8")) as FlowSeed;
const seedSchema = loadContractFile("specs/012-background-service-and-scheduled/contracts/flows-seed.schema.json");

const isFixture = (record: SeedRecord) => typeof record.mockSeedForm.faultFixtureId === "string";
const fixtures = seed.records.filter(isFixture);
// The flow runs: the ordinary runs and the one access plant. The fault fixtures are not runs.
const runs = seed.records.filter((record) => !isFixture(record));

describe("flows seed content", () => {
  it("holds six ordinary flow-run records: four succeeded, one succeeded on a second attempt, one failed", () => {
    const ordinary = runs.filter((record) => record.accessPlant !== true);
    expect(ordinary).toHaveLength(6);
    expect(ordinary.every((record) => record.kind === "flow-run")).toBe(true);
    const statuses = ordinary.map((record) => record.realInterfaceForm.status);
    expect(statuses.filter((status) => status === "Succeeded")).toHaveLength(5);
    expect(statuses.filter((status) => status === "Failed")).toHaveLength(1);
    const retried = ordinary.filter((record) => record.realInterfaceForm.attemptCount === 2);
    expect(retried).toHaveLength(1);
    expect(retried[0].realInterfaceForm.status).toBe("Succeeded");
  });

  it("holds exactly two fault fixtures, one duplicate and one malformed, inside its records like every seed", () => {
    expect(fixtures.map((record) => record.mockSeedForm.fault).sort()).toEqual(["duplicate", "malformed"]);
    expect(fixtures.map((record) => record.itemId).sort()).toEqual(["FAULT-SYS-007-DUPLICATE", "FAULT-SYS-007-MALFORMED"]);
    const duplicate = fixtures.find((record) => record.mockSeedForm.fault === "duplicate");
    const original = runs.find((record) => record.itemId === duplicate?.mockSeedForm.duplicateOf);
    expect(original?.realInterfaceForm.name).toBe(duplicate?.mockSeedForm.name);
    // A copy of the access plant would carry its marker, so the duplicate is of an ordinary run.
    expect(original?.accessPlant).toBe(false);
  });

  it("gives every flow run scope, sensitivity, a responsible person, permitted viewers, general class and marking", () => {
    for (const record of runs) {
      expect(record.scope).toBe("flows:general");
      expect(record.sensitivity).toBe("general");
      expect(record.responsiblePersonId).toBeTypeOf("string");
      expect((record.permittedViewers as string[]).length).toBeGreaterThan(0);
      expect(record.dataClass).toBe("general");
      expect(record.simulatedMarking).toBe(true);
    }
  });

  it("marks exactly one record as the access plant, PLANT-ACCESS-017, and FLOW-RUN-004 is an ordinary run", () => {
    expect(seed.records.filter((record) => record.accessPlant === true).map((record) => record.itemId)).toEqual(["PLANT-ACCESS-017"]);
    expect(seed.records.find((record) => record.itemId === "FLOW-RUN-004")?.accessPlant).toBe(false);
  });

  it("validates against contracts/flows-seed.schema.json, undeclared properties refused", () => {
    const errors = validateAgainstSchema(seedSchema as Record<string, unknown>, seed, seedSchema);
    expect(errors).toEqual([]);
    const withExtra = { ...seed, answerNote: "extra" };
    expect(validateAgainstSchema(seedSchema as Record<string, unknown>, withExtra, seedSchema).join(" ")).toContain("undeclared property answerNote");
    expect(schemaFromContract(seedSchema, "FlowRunItem")).toBeDefined();
  });
});
