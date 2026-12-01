// T065: a failure part-way through a run loses nothing (FR-005, FR-006, IT-77, SC-002, TS-08).
import { afterEach, describe, expect, it } from "vitest";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, itemsOf, runNow, runsOf } from "../support/background-helpers";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("failure part-way through a run", () => {
  it("leaves three items waiting, then a recovery run finishes all five", async () => {
    harness = await startServiceHarness({
      items: fixedItems(5),
      // The mock goes down just before the third start request is sent.
      fetchHook: ({ count }) => {
        if (count === 3) harness?.flows?.mock.manager.setFault(harness.flows.runId, "down");
      },
    });

    const first = await runNow(harness);
    expect(first).toMatchObject({ outcome: "partial", itemsHandled: 5, itemsDone: 2, itemsWaiting: 3, itemsHeldAside: 0 });
    expect(first.retries).toBeGreaterThan(0);
    expect((await itemsOf(harness)).filter((item) => item.state === "pending")).toHaveLength(3);

    // The mock is back and the circuit's open period has passed.
    harness.flows?.mock.manager.setFault(harness.flows.runId, "none");
    harness.clock.advance(120_000);
    const second = await runNow(harness);
    expect(second).toMatchObject({ outcome: "succeeded", itemsHandled: 3, itemsDone: 3 });

    const items = await itemsOf(harness);
    expect(items).toHaveLength(5);
    expect(items.every((item) => item.state === "done")).toBe(true);
    const totalDone = (await runsOf(harness)).reduce((sum, run) => sum + run.itemsDone, 0);
    expect(totalDone).toBe(5);
  });
});
