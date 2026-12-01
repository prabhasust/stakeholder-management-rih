// T037: a field of a class the target is not approved for never reaches the flows mock (FR-008, FR-013, IT-48, TS-18).
import { afterEach, describe, expect, it } from "vitest";
import { startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { connectorFor } from "../support/con-09-test-kit";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("CON-09 data-class filter", () => {
  it("sends a call without the sensitive field and names it as omitted", async () => {
    harness = await startFlowsMock();
    const connector = connectorFor(harness);

    const result = await connector.startFlow("synthetic-reminder-flow", "item-1", {
      fields: { reminderNote: { value: "value-that-must-not-leave", dataClass: "sensitive" } },
    });

    expect(result.status).toBe("success");
    expect(result.status === "success" && result.value.omittedFieldNames).toEqual(["reminderNote"]);
    const log = harness.mock.manager.status(harness.runId)?.requestLog ?? [];
    expect(log.length).toBeGreaterThan(0);
    expect(log.some((entry) => entry.fieldNames.includes("reminderNote"))).toBe(false);
    expect(JSON.stringify(log)).not.toContain("value-that-must-not-leave");
  });
});
