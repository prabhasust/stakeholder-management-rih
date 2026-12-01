// T053: the run history can show how long a result took after the event that caused it
// (FR-004, NFR-PERF-07, NFR-PERF-08, TS-07). Targets are measured at F-018 and F-032.
import { afterEach, describe, expect, it } from "vitest";
import type { Job } from "../../services/background/src/domain/job";
import type { RunHistoryEntry } from "../../services/background/src/domain/run-history";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const otherJob: Job = {
  jobId: "other-test-job",
  schedule: { anchor: "2026-12-01T01:00:00.000Z", everyMinutes: 60 },
  connectors: [],
  identityByConnector: {},
  collectItems: async () => [],
  handleItem: async () => ({ status: "done", result: {}, retries: 0, omittedFieldNames: [], refusedRecipientCount: 0 }),
};

describe("triggering event time", () => {
  it("keeps the event time and a result-ready time that is not earlier", async () => {
    harness = await startServiceHarness({ extraJobs: [otherJob] });
    harness.clock.advance(10 * 60_000);
    const eventTime = "2026-12-01T00:05:00.000Z";
    const reply = await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine, body: { triggeringEventTime: eventTime } });
    expect(reply.status).toBe(202);
    await harness.service.idle();

    const runs = await harness.call("GET", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine });
    const [entry] = (runs.body as { runs: RunHistoryEntry[] }).runs;
    expect(entry.triggeringEventTime).toBe(eventTime);
    expect(Date.parse(entry.resultReadyTime as string)).toBeGreaterThanOrEqual(Date.parse(eventTime));
  });

  it("refuses the field for another job with 400", async () => {
    harness = await startServiceHarness({ extraJobs: [otherJob] });
    const reply = await harness.call("POST", "/v1/jobs/other-test-job/runs", { bearer: harness.bearer.scenarioEngine, body: { triggeringEventTime: "2026-12-01T00:05:00.000Z" } });
    expect(reply.status).toBe(400);
    expect((reply.body as { type: string }).type).toBe("urn:srih:problem:invalid-input");
  });

  it("refuses an unknown field with 400", async () => {
    harness = await startServiceHarness();
    const reply = await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.scenarioEngine, body: { surprise: true } });
    expect(reply.status).toBe(400);
  });
});
