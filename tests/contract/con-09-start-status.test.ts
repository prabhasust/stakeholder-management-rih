// T038: start a flow by name and read its status (FR-009, IT-110, SC-004, TS-20).
import { afterEach, describe, expect, it } from "vitest";
import { startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { connectorFor } from "../support/con-09-test-kit";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("CON-09 start and status", () => {
  it("gives one new run in the mock state and returns its status", async () => {
    harness = await startFlowsMock();
    const connector = connectorFor(harness);
    const before = await connector.listFlowRuns("synthetic-reminder-flow");
    const beforeCount = before.status === "success" ? before.value.runs.length : -1;

    const started = await connector.startFlow("synthetic-reminder-flow");
    expect(started.status).toBe("success");
    if (started.status !== "success") return;
    expect(started.value.run.flowName).toBe("synthetic-reminder-flow");
    expect(started.value.run.triggerName).toBe("manual");

    const after = await connector.listFlowRuns("synthetic-reminder-flow");
    expect(after.status === "success" && after.value.runs.length).toBe(beforeCount + 1);

    const status = await connector.getFlowRun("synthetic-reminder-flow", started.value.run.runName);
    expect(status.status).toBe("success");
    expect(status.status === "success" && status.value.runName).toBe(started.value.run.runName);
    expect(status.status === "success" && status.value.status).toBe("succeeded");
  });
});
