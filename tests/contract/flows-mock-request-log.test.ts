// T024: the flows mock logs the field names it receives, never the values (FR-014, SIM-MCK-10, SIM-MCK-12, TS-30).
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { flowPath, startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("flows mock request log", () => {
  it("records every field name received and no value, and the caller's request identifier unchanged", async () => {
    harness = await startFlowsMock();
    const requestId = randomUUID();
    const trackingValue = "tracking-value-that-must-not-be-logged";

    const reply = await harness.call("POST", `${flowPath("synthetic-reminder-flow")}/triggers/manual/run`, {
      headers: { "x-ms-client-request-id": requestId, "x-ms-client-tracking-id": trackingValue },
    });
    expect(reply.status).toBe(202);

    const log = harness.mock.manager.status(harness.runId)?.requestLog ?? [];
    const entry = log.find((candidate) => candidate.requestIdentifier === requestId);
    expect(entry).toBeDefined();
    expect(entry?.fieldNames).toEqual(expect.arrayContaining(["x-ms-client-request-id", "x-ms-client-tracking-id"]));
    expect(JSON.stringify(log)).not.toContain(trackingValue);
  });

  it("refuses an undeclared body field with 400 and logs the field name only", async () => {
    harness = await startFlowsMock();
    const reply = await harness.call("POST", `${flowPath("synthetic-reminder-flow")}/triggers/manual/run`, {
      body: { recipientNote: "value-that-must-not-be-logged" },
    });
    expect(reply.status).toBe(400);

    const log = harness.mock.manager.status(harness.runId)?.requestLog ?? [];
    expect(log.some((entry) => entry.fieldNames.includes("recipientNote"))).toBe(true);
    expect(JSON.stringify(log)).not.toContain("value-that-must-not-be-logged");
  });
});
