// T036: CON-09 cannot be built for a target recorded outside Australia (FR-008, NFR-INT-08, SIM-MCK-11, IT-49, TS-19).
import { describe, expect, it } from "vitest";
import { createPowerAutomateConnector } from "../../connectors/power-automate";
import type { TargetLimits } from "../../connectors/shared/types";
import { testLimits } from "../support/con-09-test-kit";

function build(limits: TargetLimits) {
  return createPowerAutomateConnector({
    mode: "simulated",
    environment: "simulation",
    baseUrl: "http://127.0.0.1:3007",
    environmentName: "Default-synthetic",
    limits,
    credentialSource: { getCredential: async () => "MOCK-TOKEN-unit" },
  });
}

describe("CON-09 residency", () => {
  it("builds for a target in Australia", () => {
    expect(() => build(testLimits)).not.toThrow();
  });

  it("refuses to build when the processing location is not Australia", () => {
    const elsewhere = { ...testLimits, processingLocation: "Elsewhere" } as unknown as TargetLimits;
    expect(() => build(elsewhere)).toThrow(/processing location/i);
  });
});
