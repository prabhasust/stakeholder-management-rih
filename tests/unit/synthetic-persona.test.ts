// Synthetic persona behavior for FR-010, FR-011, NFR-INT-11,
// SIM-MCK-04, SIM-MCK-16, SIM-MCK-18, SYN-SAF-09 and SC-005.
import { describe, expect, it } from "vitest";
import { findFixedPersona, filterMockRecords, isMockCredentialAccepted, issueMockCredential } from "../../mocks/shared/persona";

describe("F-002 synthetic personas", () => {
  it("FR-011 loads only fixed synthetic personas", () => {
    expect(findFixedPersona("MOCK-TEST-PERSONA")?.displayName).toBe("SIMULATED DATA");
  });

  it("FR-010 refuses real and wrong-run credentials", () => {
    const credential = issueMockCredential("MOCK-TEST-PERSONA", "run-one");
    expect(isMockCredentialAccepted("real-system-token", "MOCK-TEST-PERSONA", "run-one", credential)).toBe(false);
    expect(isMockCredentialAccepted(credential.credential, "MOCK-TEST-PERSONA", "run-two", credential)).toBe(false);
  });

  it("FR-011 carries persona scope and filters synthetic records", () => {
    const credential = issueMockCredential("MOCK-READONLY-PERSONA", "run-one");
    const allowed = filterMockRecords([
      { scope: ["stakeholder:read"], sensitivity: "synthetic", name: "Allowed" },
      { scope: ["interaction:read"], sensitivity: "synthetic", name: "Refused" },
    ], credential);

    expect(credential.scope).toContain("stakeholder:read");
    expect(credential.sensitivity).toBe("synthetic");
    expect(allowed.map((record) => record.name)).toEqual(["Allowed"]);
  });
});
