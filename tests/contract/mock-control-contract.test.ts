// Mock-control contract source behavior for FR-007.
import { describe, expect, it } from "vitest";
import { assertMockControlResponseStructure, loadMockControlContract } from "../../mocks/shared/contract-loader";

describe("F-002 mock-control contract", () => {
  it("FR-007 loads the approved contract version", () => {
    const contract = loadMockControlContract(
      "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml",
    );
    expect(contract).toContain("createMockRun");
    expect(contract).toContain("resetMockRun");
  });

  it("FR-007 validates provider response structures without undeclared properties", () => {
    expect(() => assertMockControlResponseStructure("MockRunStatus", {
      runId: "run-one",
      state: "ready",
      faultMode: "none",
      ready: true,
    })).not.toThrow();
    expect(() => assertMockControlResponseStructure("MockRunStatus", {
      runId: "run-one",
      state: "ready",
      faultMode: "none",
      ready: true,
      credential: "MOCK-TOKEN-secret",
    })).toThrow();
  });
});
