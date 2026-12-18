// F-045 T039 (T-SCHED-01; FR-001, FR-016, DEC-F045-06): the job's schedule is read from `policyWatch.readIntervalDays`. With the test
// clock, a setting of 2 runs the job after 2 days and not after 1; a setting of 1 runs it after 1 day; a missing setting still runs it,
// and the run stores nothing (fail closed).
import { afterEach, describe, expect, it, vi } from "vitest";
import { Scheduler } from "../../../services/background/src/domain/scheduler";
import { startJobBench, READY_SETTINGS, type JobBench } from "../../helpers/policy-watch-job";

// Each case starts the three mocks and runs the job twice; under a busy full run that takes longer than the 5 s default.
vi.setConfig({ testTimeout: 30_000 });

const DAY = 86_400_000;
let bench: JobBench | undefined;
afterEach(async () => { await bench?.close(); bench = undefined; });

const scheduled = async (current: JobBench) => (await current.history.listForJob(current.job.jobId)).filter((entry) => entry.startedBy === "schedule" && entry.outcome !== "skipped-overlap");
async function tickAfter(current: JobBench, days: number): Promise<number> {
  current.advance(days * DAY);
  const scheduler = new Scheduler({ runner: current.runner, history: current.history, clock: current.clock });
  await scheduler.tick();
  await current.runner.idle();
  return (await scheduled(current)).length;
}

describe("T-SCHED-01 the interval comes from the setting (fr_016)", () => {
  it("fr_016 two days: not due after one day, due after two", async () => {
    bench = await startJobBench({ settings: { ...READY_SETTINGS, readIntervalDays: 2 } });
    // The anchor is the first scheduled time, so the first run is due at once; take it, then count what is due later.
    bench.advance(0);
    expect(await tickAfter(bench, 0)).toBe(1);
    expect(await tickAfter(bench, 1)).toBe(1);
    expect(await tickAfter(bench, 1)).toBe(2);
  });

  it("fr_016 one day: due after each day", async () => {
    bench = await startJobBench({ settings: { ...READY_SETTINGS, readIntervalDays: 1 } });
    expect(await tickAfter(bench, 0)).toBe(1);
    expect(await tickAfter(bench, 1)).toBe(2);
  });

  it("fr_001 a missing setting still runs the job once a day and it stores nothing", async () => {
    bench = await startJobBench({ settings: { status: "not_set", missing: ["policyWatch.readIntervalDays"] } });
    expect(await tickAfter(bench, 0)).toBe(1);
    const [entry] = await scheduled(bench);
    expect(entry.itemsHandled ?? 0).toBe(0);
    expect(bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchitems")).toHaveLength(0);
    expect(await tickAfter(bench, 1)).toBe(2);
  });
});
