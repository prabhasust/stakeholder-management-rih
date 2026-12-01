// T041: a throttled reply makes CON-09 wait at least the retry time before the next call
// (US4 scenario 4, SIM-MCK-05, SIM-M365-02, TS-10). The clock is a fake one.
import { afterEach, describe, expect, it } from "vitest";
import { startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { connectorFor, createFakeClock } from "../support/con-09-test-kit";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("CON-09 throttled", () => {
  it("makes the next call at least 30 seconds after a 429 with Retry-After 30", async () => {
    harness = await startFlowsMock();
    harness.mock.manager.setFault(harness.runId, "throttled");
    const clock = createFakeClock();
    const callTimes: number[] = [];
    const recordingFetch = (async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      callTimes.push(clock.now());
      return fetch(input, init);
    }) as typeof fetch;

    const result = await connectorFor(harness, { clock, fetchFn: recordingFetch, limits: { retryLimit: 1 } })
      .startFlow("synthetic-reminder-flow", "item-1");

    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(callTimes).toHaveLength(2);
    expect(callTimes[1] - callTimes[0]).toBeGreaterThanOrEqual(30_000);
  });
});
