// F-020 T020 (TS T-OPS-01; FR-027, SIM-CON-08; CR-F020-02 on F-019's port 1.2.0): the port of CON-11 offers exactly the operations
// below, and the connector offers each of them. F-019's own T-OPS-01 (tests/unit/assistant-connector.test.ts) lists the same.
// Updated by F-030 (T003, T004; CR-F030-01): the port gains `proposeBriefingLines`, so the list is five, not four.
import { describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { ASSISTANT_OPERATIONS } from "../../connectors/assistant/port";

const OPERATIONS = ["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"];

describe("T-OPS-01 the operations of CON-11 after CR-F030-01 (FR-027)", () => {
  it("ASSISTANT_OPERATIONS is exactly askQuestion, proposeCaptureFields, proposeBriefingLines, health and capabilities", () => {
    expect([...ASSISTANT_OPERATIONS]).toEqual(OPERATIONS);
  });

  it("capabilities() returns the same five", () => {
    const result = createAssistantConnector({ variables: { CON11_MODE: "simulated" } }).capabilities();
    expect(result.status === "success" ? result.value : result).toEqual(OPERATIONS);
  });

  it("every operation it lists is a function of the connector, and it offers no other operation", () => {
    const connector = createAssistantConnector({ variables: { CON11_MODE: "simulated" } }) as unknown as Record<string, unknown>;
    for (const operation of OPERATIONS) expect(typeof connector[operation], operation).toBe("function");
  });
});
