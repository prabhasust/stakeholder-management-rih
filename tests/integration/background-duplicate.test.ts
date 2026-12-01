// T067: the same item is never started twice (FR-006, IA-08, T-04, TS-11).
import { afterEach, describe, expect, it } from "vitest";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, flowRunsFor, itemsOf, runNow, runsOf, START_PATH } from "../support/background-helpers";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("one flow run per item", () => {
  it("gives one flow run per itemRef when the mock applies each start twice", async () => {
    harness = await startServiceHarness({ items: fixedItems(3) });
    harness.flows?.mock.manager.setFault(harness.flows.runId, "duplicate");
    await runNow(harness);
    for (const item of await itemsOf(harness)) expect(flowRunsFor(harness.flows as never, item.itemRef), item.itemRef).toBe(1);
  });

  it("gives one flow run per itemRef when a start is repeated after the mock was down", async () => {
    harness = await startServiceHarness({ items: fixedItems(3) });
    harness.flows?.mock.manager.setFault(harness.flows.runId, "down");
    await runNow(harness);
    harness.flows?.mock.manager.setFault(harness.flows.runId, "none");
    harness.clock.advance(120_000);
    await runNow(harness);
    await runNow(harness); // a third run finds every item done and starts nothing
    for (const item of await itemsOf(harness)) {
      expect(item.state).toBe("done");
      expect(flowRunsFor(harness.flows as never, item.itemRef), item.itemRef).toBe(1);
    }
  });

  it("answers 409 run-active to a manual start during a scheduled run, writes a skipped-overlap entry and still starts each item once", async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    harness = await startServiceHarness({
      items: fixedItems(2),
      fetchHook: async ({ count }) => {
        if (count === 1) await gate;
      },
    });

    harness.clock.advance(61 * 60_000);
    await harness.service.scheduler.tick(); // the scheduled run starts and waits at its first request
    const [active] = await runsOf(harness);
    expect(active.outcome).toBe("running");

    const overlap = await harness.call("POST", START_PATH, { bearer: harness.bearer.scenarioEngine });
    expect(overlap.status).toBe(409);
    expect(overlap.body).toMatchObject({ type: "urn:srih:problem:run-active", activeRunRef: active.runId });

    release();
    await harness.service.idle();
    const runs: RunHistoryEntry[] = await runsOf(harness);
    expect(runs.some((run) => run.outcome === "skipped-overlap" && run.activeRunRef === active.runId)).toBe(true);
    for (const item of await itemsOf(harness)) expect(flowRunsFor(harness.flows as never, item.itemRef)).toBe(1);
  });
});
