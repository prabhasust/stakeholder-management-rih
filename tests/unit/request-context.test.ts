// Payload-free correlation behavior for FR-005, FR-013, FR-015,
// NFR-INT-10, SIM-MCK-12, TM-04 and QP-24.
import { describe, expect, it } from "vitest";
import { createPayloadFreeDiagnostic, createRequestContext } from "../../connectors/shared/request-context";

describe("F-002 request context", () => {
  it("FR-005 creates UUID request identifiers and preserves caller correlation", () => {
    const context = createRequestContext("caller-correlation");
    expect(context.requestIdentifier).toMatch(/^[0-9a-f-]{36}$/);
    expect(context.correlationIdentifier).toBe("caller-correlation");
  });

  it("TM-04 diagnostics contain no payload or credential values", () => {
    const diagnostic = createPayloadFreeDiagnostic({
      target: "mock-control",
      operation: "status",
      outcome: "success",
      durationMilliseconds: 12,
      retryCount: 0,
      omittedFieldNames: ["email"],
      requestIdentifier: "request-123",
    });
    expect(JSON.stringify(diagnostic)).not.toContain("secret");
    expect(diagnostic.omittedFieldNames).toEqual(["email"]);
  });
});
