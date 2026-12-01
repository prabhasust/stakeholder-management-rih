// T039: a tick on a scheduled flow gives a new run with the recurrence trigger name (FR-009, SIM-RT-04, TS-21).
import { afterEach, describe, expect, it } from "vitest";
import { startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { connectorFor } from "../support/con-09-test-kit";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("CON-09 tick", () => {
  it("sends a tick and lists a new run named for the recurrence trigger", async () => {
    harness = await startFlowsMock();
    const connector = connectorFor(harness);

    const tick = await connector.sendTick("synthetic-digest-flow");
    expect(tick.status).toBe("success");

    const runs = await connector.listFlowRuns("synthetic-digest-flow");
    expect(runs.status).toBe("success");
    if (runs.status !== "success" || tick.status !== "success") return;
    const newRun = runs.value.runs.find((run) => run.runName === tick.value.run.runName);
    expect(newRun?.triggerName).toBe("Recurrence");
  });
});
