// Mode safety behavior for FR-006, FR-018, NFR-INT-05, NFR-INT-12,
// SIM-PRN-10, SIM-MCK-08, SIM-CON-09 and SC-004.
import { describe, expect, it } from "vitest";
import { selectConnectorMode } from "../../connectors/shared/mode";

describe("F-002 connector modes", () => {
  it("FR-006 refuses live mode in developer and simulated environments", () => {
    expect(() => selectConnectorMode("developer", "live"))
      .toThrow(/live mode is refused.*developer/i);
    expect(() => selectConnectorMode("simulation", "live"))
      .toThrow(/live mode is refused.*simulation/i);
  });

  it("FR-006 requires authority evidence for live mode", () => {
    expect(() => selectConnectorMode("client", "live"))
      .toThrow(/live mode is refused.*approval/i);
    expect(() => selectConnectorMode("client", "live", {
      namedAuthority: "Approved client connector owner",
      approvalRecord: "D11-certificate",
    })).toThrow(/live mode is refused.*certification/i);
  });

  it("FR-006 refuses live in every environment because F-002 has no trusted certification source", () => {
    expect(() => selectConnectorMode("client", "live", {
      namedAuthority: "Approved client connector owner",
      approvalRecord: "D11-certificate",
    })).toThrow(/live mode is refused.*certification/i);
  });
});
