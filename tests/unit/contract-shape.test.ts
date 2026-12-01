// T003: the contract-shape validator refuses what a contract does not declare.
import { describe, expect, it } from "vitest";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";

const jobControl = loadContractFile("specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml");
const health = schemaFromContract(jobControl, "Health");

describe("contract-shape validator", () => {
  it("accepts a conforming reply", () => {
    expect(validateAgainstSchema(health, { status: "ok", dependencies: { "CON-09": "ok" } }, jobControl)).toEqual([]);
  });

  it("refuses an undeclared property", () => {
    const errors = validateAgainstSchema(health, { status: "ok", detail: "extra" }, jobControl);
    expect(errors.join(" ")).toContain("undeclared property detail");
  });

  it("refuses a missing required field", () => {
    const errors = validateAgainstSchema(health, {}, jobControl);
    expect(errors.join(" ")).toContain("missing required property status");
  });

  it("refuses a value outside an enumeration", () => {
    const errors = validateAgainstSchema(health, { status: "great" }, jobControl);
    expect(errors.join(" ")).toContain("not one of");
  });

  it("follows a $ref and checks the referenced shape", () => {
    const page = schemaFromContract(jobControl, "RunHistoryPage");
    const errors = validateAgainstSchema(page, { runs: [{ runId: "not-a-uuid" }] }, jobControl);
    expect(errors.length).toBeGreaterThan(0);
  });
});
