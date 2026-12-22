// F-045 T038 (T-READ-04; FR-001, NFR-INT-03): a second start while the watch read is running is `skipped-overlap`, and no item is
// stored twice.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PublicFeedsPort } from "../../../connectors/public-sources/port";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

// The first read of the policy items waits at this gate until the test lets it go, so a second start can arrive while the run is active.
let release: () => void = () => undefined;
let reachGate: () => void = () => undefined;
const open = new Promise<void>((resolve) => { release = resolve; });
const reached = new Promise<void>((resolve) => { reachGate = resolve; });

const holdFirstRead = (feeds: PublicFeedsPort): PublicFeedsPort => {
  let held = false;
  return {
    startPosition: (...args) => feeds.startPosition(...args),
    readDirectoryChanges: (...args) => feeds.readDirectoryChanges(...args),
    readOpenConsultations: (...args) => feeds.readOpenConsultations(...args),
    health: () => feeds.health(),
    capabilities: () => feeds.capabilities(),
    async readPolicyItems(...args) {
      if (!held) { held = true; reachGate(); await open; }
      return feeds.readPolicyItems(...args);
    },
  };
};

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench({ wrapFeeds: holdFirstRead }); });
afterAll(async () => { await bench.close(); });

const storedIds = () => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchitems").map((row) => String(row.srih_sourceitemid));

describe("T-READ-04 one run at a time (fr_001, nfr_int_03)", () => {
  it("nfr_int_03 a second start during a run is skipped-overlap and stores nothing; the first run stores each item once", async () => {
    const first = await bench.runner.start(bench.job, { startedBy: "manual" });
    await reached;
    const second = await bench.runner.start(bench.job, { startedBy: "manual" });
    expect(second.overlapped).toBe(true);
    expect(second.entry.outcome).toBe("skipped-overlap");
    expect(storedIds()).toHaveLength(0);

    release();
    const ended = await first.done;
    expect(ended.outcome).toBe("succeeded");
    expect(storedIds().length).toBeGreaterThan(0);
    expect(new Set(storedIds()).size).toBe(storedIds().length);
  });
});
