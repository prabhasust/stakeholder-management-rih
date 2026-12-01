// T086: CON-09 stays inside half of the request limit while a whole job run goes through it
// (NFR-PERF-10, NFR-PERF-07, NFR-PERF-08; SC-005). The limit is the test-only fixture value, not a real one (DEC-F012-01).
// The mock start within 300 seconds is timed once, in tests/integration/local-start.test.ts (T047), not repeated here.
// NFR-PERF-07 (30 minutes) and NFR-PERF-08 (5 minutes) are evidence fields only in F-012: the run history records the
// event time and the result-ready time; the targets are measured at F-018 and F-032.
import { afterEach, describe, expect, it } from "vitest";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { fixedItems, itemsOf, runNow } from "../support/background-helpers";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("CON-09 request budget", () => {
  it("sends at most half of the limit in each period when a run handles more items than that, and finishes every item", async () => {
    const limitPerMinute = 10;
    const itemCount = 18;
    const sendTimes: number[] = [];
    harness = await startServiceHarness({
      items: fixedItems(itemCount),
      connectorLimits: { rateLimit: { requests: limitPerMinute, unit: "minute" } },
      fetchHook: ({ method }) => {
        if (method === "POST") sendTimes.push(harness?.clock.now().getTime() ?? 0);
      },
    });

    const run = await runNow(harness);
    expect(run).toMatchObject({ outcome: "succeeded", itemsHandled: itemCount, itemsDone: itemCount });
    expect((await itemsOf(harness)).every((item) => item.state === "done")).toBe(true);

    const perMinute = new Map<number, number>();
    for (const time of sendTimes) perMinute.set(Math.floor(time / 60_000), (perMinute.get(Math.floor(time / 60_000)) ?? 0) + 1);
    expect(sendTimes).toHaveLength(itemCount);
    for (const count of perMinute.values()) expect(count).toBeLessThanOrEqual(limitPerMinute / 2);
    expect(perMinute.size).toBeGreaterThanOrEqual(Math.ceil(itemCount / (limitPerMinute / 2)));
  });

  it("records the event time and the result-ready time so the 30 minute and 5 minute targets can be measured later", async () => {
    harness = await startServiceHarness({ items: fixedItems(1) });
    harness.clock.advance(60_000);
    const reply = await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", {
      bearer: harness.bearer.scenarioEngine, body: { triggeringEventTime: "2026-12-01T00:00:10.000Z" },
    });
    expect(reply.status).toBe(202);
    await harness.service.idle();
    const [entry] = await harness.service.history.listForJob("synthetic-test-job");
    expect(entry.triggeringEventTime).toBe("2026-12-01T00:00:10.000Z");
    expect(Date.parse(entry.resultReadyTime as string) - Date.parse(entry.triggeringEventTime as string)).toBeGreaterThanOrEqual(0);
  });
});
