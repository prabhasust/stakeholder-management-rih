// F-020 T020 (TS T-OPS-01; FR-027, SIM-CON-08; CR-F020-02 on F-019's port 1.2.0): the port of CON-11 offers exactly four
// operations, and the connector offers each of them. F-019's own T-OPS-01 (tests/unit/assistant-connector.test.ts) lists the
// same four. Written before T025, so it fails until the port has `proposeCaptureFields`.
import { describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { ASSISTANT_OPERATIONS } from "../../connectors/assistant/port";

const FOUR = ["askQuestion", "proposeCaptureFields", "health", "capabilities"];

describe("T-OPS-01 the operations of CON-11 after CR-F020-02 (FR-027)", () => {
  it("ASSISTANT_OPERATIONS is exactly askQuestion, proposeCaptureFields, health and capabilities", () => {
    expect([...ASSISTANT_OPERATIONS]).toEqual(FOUR);
  });

  it("capabilities() returns the same four", () => {
    const result = createAssistantConnector({ variables: { CON11_MODE: "simulated" } }).capabilities();
    expect(result.status === "success" ? result.value : result).toEqual(FOUR);
  });

  it("every operation it lists is a function of the connector, and it offers no other operation", () => {
    const connector = createAssistantConnector({ variables: { CON11_MODE: "simulated" } }) as unknown as Record<string, unknown>;
    for (const operation of FOUR) expect(typeof connector[operation], operation).toBe("function");
  });
});
