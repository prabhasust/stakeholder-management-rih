// T025: resetting a flows mock run returns it to the seed state (FR-014, SIM-MCK-06, TS-31).
import { afterEach, describe, expect, it } from "vitest";
import { createMockControlServer } from "../../mocks/shared/mock-control-server";
import { flowPath, startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

interface RunPage {
  value: Array<{ name: string }>;
}

describe("flows mock reset", () => {
  it("returns listFlowRuns to the seed state and the fault to none", async () => {
    harness = await startFlowsMock();
    const listPath = `${flowPath("synthetic-reminder-flow")}/runs`;
    const seedCount = ((await harness.call("GET", listPath)).body as RunPage).value.length;
    expect(seedCount).toBe(3);

    await harness.call("POST", `${flowPath("synthetic-reminder-flow")}/triggers/manual/run`);
    await harness.call("POST", `${flowPath("synthetic-reminder-flow")}/triggers/Recurrence/run`);
    expect(((await harness.call("GET", listPath)).body as RunPage).value).toHaveLength(seedCount + 2);

    harness.mock.manager.setFault(harness.runId, "down");
    expect(harness.mock.manager.status(harness.runId)?.faultMode).toBe("down");

    // The F-002 mock-control API shares the manager, so its reset also clears the flow runs.
    const control = createMockControlServer({ manager: harness.mock.manager });
    await new Promise<void>((resolve) => control.listen(0, "127.0.0.1", resolve));
    const controlPort = (control.address() as { port: number }).port;
    try {
      const reset = await fetch(`http://127.0.0.1:${controlPort}/v1/mock-runs/${harness.runId}/reset`, {
        method: "POST",
        headers: { authorization: `Bearer ${harness.credential}` },
      });
      expect(reset.status).toBe(204);
    } finally {
      control.closeAllConnections();
      await new Promise<void>((resolve) => control.close(() => resolve()));
    }

    expect(harness.mock.manager.status(harness.runId)?.faultMode).toBe("none");
    expect(((await harness.call("GET", listPath)).body as RunPage).value).toHaveLength(seedCount);
  });
});
