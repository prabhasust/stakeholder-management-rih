// T048: the schedule runs the synthetic test job once when its time comes (FR-001, FR-002, FR-004, SC-001, TS-01).
import { afterEach, describe, expect, it } from "vitest";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const threeItems = (context: { requestIdentifier: string }) => [1, 2, 3].map((number) => ({ itemKey: `${context.requestIdentifier}-${number}` }));

describe("scheduled run", () => {
  it("runs the synthetic test job once after the anchor and records it in the run history", async () => {
    harness = await startServiceHarness({ items: threeItems });
    await harness.service.scheduler.tick();
    await harness.service.idle();
    const before = await harness.call("GET", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine });
    expect((before.body as { runs: unknown[] }).runs).toHaveLength(0);

    harness.clock.advance(61 * 60_000); // 01:01, past the 01:00 anchor
    await harness.service.scheduler.tick();
    await harness.service.idle();
    await harness.service.scheduler.tick(); // the same time again must not start a second run
    await harness.service.idle();

    const reply = await harness.call("GET", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine });
    expect(reply.status).toBe(200);
    const runs = (reply.body as { runs: RunHistoryEntry[] }).runs;
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({
      jobId: "synthetic-test-job",
      startedBy: "schedule",
      late: false,
      outcome: "succeeded",
      itemsHandled: 3,
      itemsDone: 3,
    });
    expect(runs[0].startTime).toBeTypeOf("string");
    expect(runs[0].endTime).toBeTypeOf("string");
  });
});
