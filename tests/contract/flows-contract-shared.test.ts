// T023: one contract file serves the flows mock and CON-09 (FR-011, FR-015, SIM-MCK-01, TS-29).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { FLOWS_CONTRACT_PATH as CONNECTOR_CONTRACT_PATH } from "../../connectors/power-automate/mapping";
import { FLOWS_CONTRACT_PATH as MOCK_CONTRACT_PATH } from "../../mocks/flows/server";
import { flowPath, startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";

const SPEC_COPY = "specs/012-background-service-and-scheduled/contracts/power-automate-flows.openapi.yaml";
const contract = loadContractFile("contracts/power-automate/flows.openapi.yaml");

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("shared flows contract file", () => {
  it("is the one file both the flows mock and CON-09 load", () => {
    expect(MOCK_CONTRACT_PATH).toBe("contracts/power-automate/flows.openapi.yaml");
    expect(CONNECTOR_CONTRACT_PATH).toBe(MOCK_CONTRACT_PATH);
  });

  it("is identical to the approved copy under specs/", () => {
    expect(readFileSync("contracts/power-automate/flows.openapi.yaml", "utf8")).toBe(readFileSync(SPEC_COPY, "utf8"));
  });

  it("validates every mock reply, undeclared properties refused", async () => {
    harness = await startFlowsMock();
    const started = await harness.call("POST", `${flowPath("synthetic-reminder-flow")}/triggers/manual/run`);
    expect(started.status).toBe(202);
    expect(validateAgainstSchema(schemaFromContract(contract, "FlowRun"), started.body, contract)).toEqual([]);

    const page = await harness.call("GET", `${flowPath("synthetic-reminder-flow")}/runs`);
    expect(page.status).toBe(200);
    expect(validateAgainstSchema(schemaFromContract(contract, "FlowRunPage"), page.body, contract)).toEqual([]);

    const one = await harness.call("GET", `${flowPath("synthetic-reminder-flow")}/runs/synthetic-run-001`);
    expect(one.status).toBe(200);
    expect(validateAgainstSchema(schemaFromContract(contract, "FlowRun"), one.body, contract)).toEqual([]);

    const missing = await harness.call("GET", `${flowPath("synthetic-reminder-flow")}/runs/does-not-exist`);
    expect(missing.status).toBe(404);
    expect(validateAgainstSchema(schemaFromContract(contract, "ErrorBody"), missing.body, contract)).toEqual([]);

    const undeclared = validateAgainstSchema(schemaFromContract(contract, "FlowRun"), { ...(one.body as object), extra: 1 }, contract);
    expect(undeclared.join(" ")).toContain("undeclared property extra");
  });
});
