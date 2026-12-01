// T068: a malformed item is held aside as bad_data while the other items finish (FR-006, NFR-INT-03, TS-12).
import { afterEach, describe, expect, it } from "vitest";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { itemsOf, runNow } from "../support/background-helpers";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("malformed item", () => {
  it("is held aside with bad_data and counted as rejected; the other items finish", async () => {
    harness = await startServiceHarness({
      // An item key with a space makes an itemRef the contract does not allow.
      items: () => [{ itemKey: "item-1" }, { itemKey: "item 2 is malformed" }, { itemKey: "item-3" }],
    });
    const run = await runNow(harness);
    expect(run).toMatchObject({ outcome: "partial", itemsHandled: 3, itemsDone: 2, itemsHeldAside: 1, itemsRejected: 1 });

    const items = await itemsOf(harness);
    const rejected = items.find((item) => item.state === "held-aside");
    expect(rejected).toMatchObject({ lastFailureCategory: "bad_data" });
    expect(items.filter((item) => item.state === "done")).toHaveLength(2);
    expect(harness.con13.received).toHaveLength(1);
    expect(harness.con13.received[0].failureCategory).toBe("bad_data");
  });

  it("holds aside every item when the mock answers with a body that does not match the contract", async () => {
    harness = await startServiceHarness({ items: () => [{ itemKey: "item-1" }, { itemKey: "item-2" }] });
    harness.flows?.mock.manager.setFault(harness.flows.runId, "bad_data");
    const run = await runNow(harness);
    expect(run).toMatchObject({ itemsHeldAside: 2, itemsRejected: 2, itemsDone: 0, failureCategory: "bad_data" });
  });
});
