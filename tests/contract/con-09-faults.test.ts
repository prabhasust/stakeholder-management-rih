// T040: each fault the flows mock can show ends in the shared error taxonomy (FR-010, FR-013, SIM-CON-04,
// SIM-CON-05, SIM-CON-08, T-08, T-20, TS-22).
import { createServer } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { connectorFor, createFakeClock } from "../support/con-09-test-kit";

let harness: FlowsMockHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

function category(result: { status: string; error?: { category: string } }): string | undefined {
  return result.status === "failure" ? result.error?.category : undefined;
}

describe("CON-09 faults", () => {
  it("gives not_found for an unknown flow", async () => {
    harness = await startFlowsMock();
    const result = await connectorFor(harness, { clock: createFakeClock() }).startFlow("no-such-flow");
    expect(category(result)).toBe("not_found");
  });

  it("gives unavailable when the mock is down", async () => {
    harness = await startFlowsMock();
    harness.mock.manager.setFault(harness.runId, "down");
    const result = await connectorFor(harness, { clock: createFakeClock() }).startFlow("synthetic-reminder-flow");
    expect(category(result)).toBe("unavailable");
  });

  it("gives timeout before the mock's 10 second delay ends", async () => {
    harness = await startFlowsMock();
    harness.mock.manager.setFault(harness.runId, "slow");
    const startedAt = Date.now();
    const result = await connectorFor(harness, { limits: { timeoutMilliseconds: 300, retryLimit: 0 }, clock: createFakeClock() })
      .startFlow("synthetic-reminder-flow");
    expect(category(result)).toBe("timeout");
    expect(Date.now() - startedAt).toBeLessThan(5_000);
  });

  it("gives bad_data for a reply that does not match the contract, and loses no run", async () => {
    harness = await startFlowsMock();
    harness.mock.manager.setFault(harness.runId, "bad_data");
    const connector = connectorFor(harness, { clock: createFakeClock() });
    expect(category(await connector.startFlow("synthetic-reminder-flow"))).toBe("bad_data");
    expect(category(await connector.getFlowRun("synthetic-reminder-flow", "synthetic-run-001"))).toBe("bad_data");
    harness.mock.manager.setFault(harness.runId, "none");
    const runs = await connector.listFlowRuns("synthetic-reminder-flow");
    // The seeded runs are still all there: the start that gave bad data created one run, nothing was lost.
    expect(runs.status === "success" && runs.value.runs.length).toBeGreaterThanOrEqual(3);
  });

  it("gives one run when the mock applies a start twice", async () => {
    harness = await startFlowsMock();
    harness.mock.manager.setFault(harness.runId, "duplicate");
    const connector = connectorFor(harness, { clock: createFakeClock() });
    const before = await connector.listFlowRuns("synthetic-reminder-flow");
    const started = await connector.startFlow("synthetic-reminder-flow", "item-dup-1");
    expect(started.status).toBe("success");
    const after = await connector.listFlowRuns("synthetic-reminder-flow");
    expect(before.status === "success" && after.status === "success" && after.value.runs.length - before.value.runs.length).toBe(1);
  });

  it("gives bad_data for a page whose nextLink points at another origin, and sends that origin nothing", async () => {
    harness = await startFlowsMock();
    const otherRequests: string[] = [];
    const other = createServer((request, response) => {
      otherRequests.push(request.url ?? "");
      response.end("{}");
    });
    await new Promise<void>((resolve) => other.listen(0, "127.0.0.1", resolve));
    const otherPort = (other.address() as { port: number }).port;
    try {
      harness.mock.setNextLink(`http://127.0.0.1:${otherPort}/providers/next?api-version=2016-11-01`);
      const result = await connectorFor(harness, { clock: createFakeClock() }).listFlowRuns("synthetic-reminder-flow");
      expect(category(result)).toBe("bad_data");
      expect(otherRequests).toEqual([]);
    } finally {
      other.closeAllConnections();
      await new Promise<void>((resolve) => other.close(() => resolve()));
    }
  });
});
