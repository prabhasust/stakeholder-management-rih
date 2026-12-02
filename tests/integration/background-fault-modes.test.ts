// T071: for each fault the mock can show, and for a failure part-way, the counts show no item lost, no result
// duplicated and one alert for each item that used up its retries (FR-005, FR-006, NFR-002, SC-002).
// The three counts are worked out here, from the stores and the mock, not taken from TS-08 to TS-13.
import { afterEach, describe, expect, it } from "vitest";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, flowRunsFor, itemsOf, runNow } from "../support/background-helpers";

const ITEMS = 4;

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

async function countsAfter(current: ServiceHarness): Promise<{ lost: number; duplicated: number; alerts: number; exhausted: number }> {
  await current.service.alerts.flush();
  const items = await itemsOf(current);
  const accountedFor = items.filter((item) => ["done", "pending", "held-aside", "discarded"].includes(item.state)).length;
  const duplicated = items.filter((item) => flowRunsFor(current.flows as never, item.itemRef) > 1).length;
  return {
    lost: ITEMS - accountedFor,
    duplicated,
    alerts: current.con13.received.length,
    exhausted: items.filter((item) => item.state === "held-aside").length,
  };
}

const FAULTS: FaultMode[] = ["down", "slow", "throttled", "bad_data", "duplicate"];

describe("fault counts", () => {
  for (const fault of FAULTS) {
    it(`gives 0 lost, 0 duplicated and one alert per exhausted item under the ${fault} fault`, async () => {
      harness = await startServiceHarness({ items: fixedItems(ITEMS), connectorLimits: { timeoutMilliseconds: 200, retryLimit: 1 } });
      harness.flows?.mock.manager.setFault(harness.flows.runId, fault);
      await runNow(harness);

      let counts = await countsAfter(harness);
      expect(counts.lost, "items lost").toBe(0);
      expect(counts.duplicated, "results duplicated").toBe(0);
      expect(counts.alerts, "alerts").toBe(counts.exhausted);

      // The fault ends; whatever waited is finished, and the counts still hold.
      harness.flows?.mock.manager.setFault(harness.flows.runId, "none");
      harness.clock.advance(120_000);
      await runNow(harness);
      counts = await countsAfter(harness);
      expect(counts.lost).toBe(0);
      expect(counts.duplicated).toBe(0);
      expect(counts.alerts).toBe(counts.exhausted);
    });
  }

  it("gives the same counts for a failure part-way through a run", async () => {
    harness = await startServiceHarness({
      items: fixedItems(ITEMS),
      fetchHook: ({ count }) => {
        if (count === 3) harness?.flows?.mock.manager.setFault(harness.flows.runId, "down");
      },
    });
    await runNow(harness);
    harness.flows?.mock.manager.setFault(harness.flows.runId, "none");
    harness.clock.advance(120_000);
    await runNow(harness);
    const counts = await countsAfter(harness);
    expect(counts).toEqual({ lost: 0, duplicated: 0, alerts: 0, exhausted: 0 });
    expect((await itemsOf(harness)).every((item) => item.state === "done")).toBe(true);
  });
});
