// T054: times missed while the service was stopped run once, marked late (FR-002, D-Q4, TS-15).
import { afterEach, describe, expect, it } from "vitest";
import { dueTimes } from "../../services/background/src/domain/scheduler";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { InMemoryWorkItemStore } from "../../services/background/src/adapters/in-memory-work-item-store";
import { createRunHistoryEntry, type RunHistoryEntry } from "../../services/background/src/domain/run-history";
import { createTestClock, startServiceHarness, type ServiceHarness } from "../support/background-harness";

const schedule = { anchor: "2026-12-01T00:00:00.000Z", everyMinutes: 60 };

describe("due times", () => {
  it("lists every scheduled time after the last scheduled start, up to now", () => {
    const due = dueTimes(schedule, "2026-12-01T00:00:03.000Z", new Date("2026-12-01T03:30:00.000Z"));
    expect(due).toEqual(["2026-12-01T01:00:00.000Z", "2026-12-01T02:00:00.000Z", "2026-12-01T03:00:00.000Z"]);
  });

  it("starts from the anchor when nothing has run, and lists nothing before it", () => {
    expect(dueTimes(schedule, undefined, new Date("2026-11-30T23:59:00.000Z"))).toEqual([]);
    expect(dueTimes(schedule, undefined, new Date("2026-12-01T00:00:00.000Z"))).toEqual(["2026-12-01T00:00:00.000Z"]);
  });

  it("lists nothing when the last start is already the latest due time", () => {
    expect(dueTimes(schedule, "2026-12-01T03:00:04.000Z", new Date("2026-12-01T03:30:00.000Z"))).toEqual([]);
  });
});

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

describe("start-up after being stopped across three scheduled times", () => {
  it("gives one late scheduled run with the first missed time and the missed count", async () => {
    // The stores outlive the first service object, as the durable store will (DEC-F012-02).
    const runHistory = new InMemoryRunHistoryStore();
    const workItems = new InMemoryWorkItemStore();
    const earlier: RunHistoryEntry = createRunHistoryEntry({
      runId: "aaaaaaaa-0c1d-4a53-9a51-3f4f8d8f2a01",
      jobId: "synthetic-test-job",
      startedBy: "schedule",
      startTime: "2026-12-01T00:00:00.000Z",
      requestIdentifier: "0b8c3f5e-5a3b-4d6e-8f21-6f2d3a7b9c11",
      outcome: "succeeded",
      endTime: "2026-12-01T00:00:01.000Z",
    });
    await runHistory.add(earlier);

    harness = await startServiceHarness({
      anchor: "2026-12-01T00:00:00.000Z",
      clock: createTestClock("2026-12-01T03:30:00.000Z"),
      stores: { runHistory, workItems },
    });
    await harness.service.idle();

    const runs = await runHistory.listForJob("synthetic-test-job");
    expect(runs).toHaveLength(2);
    expect(runs[0]).toMatchObject({
      startedBy: "schedule",
      late: true,
      firstMissedTime: "2026-12-01T01:00:00.000Z",
      missedCount: 3,
    });
  });
});
