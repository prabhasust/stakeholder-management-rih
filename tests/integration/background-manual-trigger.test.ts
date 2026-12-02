// T049: a manual start gives the same result as a scheduled one (FR-002, SC-001, TS-02).
import { afterEach, describe, expect, it } from "vitest";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const threeItems = (context: { requestIdentifier: string }) => [1, 2, 3].map((number) => ({ itemKey: `${context.requestIdentifier}-${number}` }));

describe("manual trigger", () => {
  it("gives 202 and the same item results as the scheduled run", async () => {
    harness = await startServiceHarness({ items: threeItems });
    harness.clock.advance(61 * 60_000);
    await harness.service.scheduler.tick();
    await harness.service.idle();

    const started = await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.testRunner });
    expect(started.status).toBe(202);
    expect((started.body as RunHistoryEntry).startedBy).toBe("manual");
    await harness.service.idle();

    const reply = await harness.call("GET", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.testRunner });
    const runs = (reply.body as { runs: RunHistoryEntry[] }).runs;
    const manual = runs.find((run) => run.startedBy === "manual") as RunHistoryEntry;
    const scheduled = runs.find((run) => run.startedBy === "schedule") as RunHistoryEntry;
    for (const field of ["outcome", "itemsHandled", "itemsDone", "itemsHeldAside", "itemsRejected", "itemsWaiting", "retries"] as const) {
      expect(manual[field], field).toEqual(scheduled[field]);
    }
    expect(manual.outcome).toBe("succeeded");
  });

  it("accepts a manual trigger for every job the service lists", async () => {
    harness = await startServiceHarness({ items: threeItems });
    const listed = await harness.call("GET", "/v1/jobs", { bearer: harness.bearer.scenarioEngine });
    expect(listed.status).toBe(200);
    const jobs = (listed.body as { jobs: Array<{ jobId: string }> }).jobs;
    expect(jobs.length).toBeGreaterThan(0);
    for (const job of jobs) {
      const reply = await harness.call("POST", `/v1/jobs/${job.jobId}/runs`, { bearer: harness.bearer.scenarioEngine });
      expect(reply.status, job.jobId).toBe(202);
      await harness.service.idle();
    }
  });
});
