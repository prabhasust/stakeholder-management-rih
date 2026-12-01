// T069: a service that stops mid-run loses nothing when a new one starts on the same stores
// (FR-006, NFR-AVL-12, SC-002, TS-13). Evidence is Inferred: the stores outlive the service object here;
// a real restart needs the durable store (DEC-F012-02).
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "../../services/background/src/adapters/in-memory-work-item-store";
import { startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { createTestClock, startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, itemsOf, runsOf, START_PATH } from "../support/background-helpers";

let flows: FlowsMockHarness | undefined;
const harnesses: ServiceHarness[] = [];
afterEach(async () => {
  for (const running of harnesses.splice(0)) await running.stop().catch(() => undefined);
  await flows?.stop();
  flows = undefined;
});

const hashOf = (value: unknown): string => createHash("sha256").update(JSON.stringify(value)).digest("hex");

describe("restart", () => {
  it("marks the old run interrupted, finishes the unfinished items in a recovery run and leaves item content unchanged", async () => {
    flows = await startFlowsMock();
    const runHistory = new InMemoryRunHistoryStore();
    const workItems = new InMemoryWorkItemStore();
    const clock = createTestClock("2026-12-01T00:00:00.000Z");

    // The first service holds its run open at the second request, as if the process were killed there.
    const never = new Promise<void>(() => undefined);
    const first = await startServiceHarness({
      flows, clock, stores: { runHistory, workItems }, items: fixedItems(4),
      fetchHook: async ({ count }) => {
        if (count === 2) await never;
      },
    });
    // Not added to `harnesses`: stopping it would wait for the run that never ends.
    await first.call("POST", START_PATH, { bearer: first.bearer.scenarioEngine });
    await new Promise((resolve) => setTimeout(resolve, 100));
    const stuck = (await itemsOf(first)).filter((item) => item.state === "in-progress");
    expect(stuck).toHaveLength(1);
    const contentBefore = hashOf((await itemsOf(first)).map((item) => ({ itemRef: item.itemRef, content: item.content })));
    await first.service.halt();

    const second = await startServiceHarness({ flows, clock, stores: { runHistory, workItems }, items: fixedItems(4) });
    harnesses.push(second);
    await second.service.idle();

    const runs = await runsOf(second);
    expect(runs.filter((run) => run.outcome === "interrupted")).toHaveLength(1);
    const recovery = runs.find((run) => run.startedBy === "recovery");
    expect(recovery).toMatchObject({ outcome: "succeeded" });
    const items = await itemsOf(second);
    expect(items.every((item) => item.state === "done")).toBe(true);
    expect(hashOf(items.map((item) => ({ itemRef: item.itemRef, content: item.content })))).toBe(contentBefore);
  });
});
