// T015: what the flows seed holds (FR-017, SYN-SEED-02, SYN-CHK-19, spec P-02, SC-007, TS-35).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";

interface FlowSeed {
  records: Array<Record<string, unknown> & { realInterfaceForm: Record<string, unknown> }>;
  faultFixtures: Array<{ fixtureId: string; faultKind: string }>;
  flows: Array<{ flowName: string }>;
}

const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-007.json", "utf8")) as FlowSeed;
const seedSchema = loadContractFile("specs/012-background-service-and-scheduled/contracts/flows-seed.schema.json");

describe("flows seed content", () => {
  it("holds six flow-run records: four succeeded, one succeeded on a second attempt, one failed", () => {
    expect(seed.records).toHaveLength(6);
    expect(seed.records.every((record) => record.kind === "flow-run")).toBe(true);
    const statuses = seed.records.map((record) => record.realInterfaceForm.status);
    expect(statuses.filter((status) => status === "Succeeded")).toHaveLength(5);
    expect(statuses.filter((status) => status === "Failed")).toHaveLength(1);
    const retried = seed.records.filter((record) => record.realInterfaceForm.attemptCount === 2);
    expect(retried).toHaveLength(1);
    expect(retried[0].realInterfaceForm.status).toBe("Succeeded");
  });

  it("keeps the two fault fixtures out of the records and writes them to faults.yaml", () => {
    expect(seed.faultFixtures.map((fixture) => fixture.faultKind).sort()).toEqual(["duplicate", "malformed"]);
    const faults = loadContractFile("data/synthetic/faults.yaml") as { faultFixtures: Array<{ fixtureId: string }> };
    expect(faults.faultFixtures.map((fixture) => fixture.fixtureId).sort()).toEqual([
      "FAULT-SYS-007-DUPLICATE",
      "FAULT-SYS-007-MALFORMED",
    ]);
    const recordIds = seed.records.map((record) => record.itemId);
    for (const fixture of faults.faultFixtures) expect(recordIds).not.toContain(fixture.fixtureId);
  });

  it("gives every record scope, sensitivity, a responsible person, permitted viewers, general class and marking", () => {
    for (const record of seed.records) {
      expect(record.scope).toBe("flows:general");
      expect(record.sensitivity).toBe("general");
      expect(record.responsiblePersonId).toBeTypeOf("string");
      expect((record.permittedViewers as string[]).length).toBeGreaterThan(0);
      expect(record.dataClass).toBe("general");
      expect(record.simulatedMarking).toBe(true);
    }
  });

  it("marks exactly one record as the access plant", () => {
    expect(seed.records.filter((record) => record.accessPlant === true)).toHaveLength(1);
  });

  it("validates against contracts/flows-seed.schema.json, undeclared properties refused", () => {
    const errors = validateAgainstSchema(seedSchema as Record<string, unknown>, seed, seedSchema);
    expect(errors).toEqual([]);
    const withExtra = { ...seed, answerNote: "extra" };
    expect(validateAgainstSchema(seedSchema as Record<string, unknown>, withExtra, seedSchema).join(" ")).toContain("undeclared property answerNote");
    expect(schemaFromContract(seedSchema, "FlowRunItem")).toBeDefined();
  });
});
