// T033: a copied FlowRun reply maps to the canonical flow run (FR-010, SIM-CON-07, CF-03, TS-27).
import { describe, expect, it } from "vitest";
import { parseFlowRun } from "../../connectors/power-automate/mapping";

const reply = {
  name: "synthetic-run-001",
  properties: {
    status: "Succeeded",
    startTime: "2026-12-01T08:00:00.000Z",
    endTime: "2026-12-01T08:02:00.000Z",
    trigger: { name: "manual" },
    correlation: { clientTrackingId: "synthetic-reminder-flow:seed-001" },
  },
};

describe("CON-09 field mapping", () => {
  it("maps a copied FlowRun reply to the canonical flow run with the same name, status and times", () => {
    expect(parseFlowRun("synthetic-reminder-flow", reply)).toEqual({
      flowName: "synthetic-reminder-flow",
      runName: "synthetic-run-001",
      status: "succeeded",
      startTime: "2026-12-01T08:00:00.000Z",
      endTime: "2026-12-01T08:02:00.000Z",
      triggerName: "manual",
      clientTrackingId: "synthetic-reminder-flow:seed-001",
    });
  });

  it("maps every status of the copied interface", () => {
    const statuses = { Running: "running", Succeeded: "succeeded", Failed: "failed", Cancelled: "cancelled" } as const;
    for (const [copied, canonical] of Object.entries(statuses)) {
      const mapped = parseFlowRun("synthetic-reminder-flow", { ...reply, properties: { ...reply.properties, status: copied } });
      expect(mapped?.status).toBe(canonical);
    }
  });

  it("refuses a reply with an undeclared property, a missing field or an unknown status", () => {
    expect(parseFlowRun("synthetic-reminder-flow", { ...reply, extra: true })).toBeUndefined();
    expect(parseFlowRun("synthetic-reminder-flow", { name: "synthetic-run-001" })).toBeUndefined();
    expect(parseFlowRun("synthetic-reminder-flow", { ...reply, properties: { ...reply.properties, status: "Unknown" } })).toBeUndefined();
    expect(parseFlowRun("synthetic-reminder-flow", "malformed")).toBeUndefined();
  });
});
