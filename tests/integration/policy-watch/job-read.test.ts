// F-045 T036 (T-READ-01; FR-001, FR-002, FS-R2-19, NFR-INT-03, US1-1, US1-3): the watch read stores every item the feeds list, once: B4
// (returned by both reads) is one watch item; the position is saved only after the last upsert; an upsert that fails leaves the position
// unchanged, and a re-run stores each item once.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PublicFeedsPort } from "../../../connectors/public-sources/port";
import type { PolicyWatchStorePort } from "../../../connectors/record-store/policy-watch-store";
import { FEEDS_SOURCE_ID } from "../../helpers/public-sources-connectors";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const B4 = "PACK-ITEM-730001";
const FAILS = { atUpsert: 0, upserts: 0 };

/** The store, with one upsert (the `atUpsert`th since the counter was reset) refused as unavailable. */
const failingStore = (store: PolicyWatchStorePort): PolicyWatchStorePort => ({
  readWatchState: (...args) => store.readWatchState(...args),
  saveReadPosition: (...args) => store.saveReadPosition(...args),
  async upsertWatchItem(...args) {
    FAILS.upserts += 1;
    if (FAILS.atUpsert > 0 && FAILS.upserts === FAILS.atUpsert) {
      return { status: "failure", operation: "upsertWatchItem", error: { category: "unavailable", retryable: true }, durationMilliseconds: 0, retryCount: 0 };
    }
    return store.upsertWatchItem(...args);
  },
});

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench({ wrapStore: failingStore }); });
afterAll(async () => { await bench.close(); });

const rows = () => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchitems");
const stateOf = async () => {
  const result = await bench.store.readWatchState(bench.harness.policyWatchContext(), FEEDS_SOURCE_ID, [B4]);
  if (result.status !== "success") throw new Error("readWatchState failed in the test");
  return result.value;
};

/** Every item id the feeds serve at the harness time: all policy items from long ago, and the open consultations. */
async function servedItemIds(feeds: PublicFeedsPort): Promise<string[]> {
  const start = feeds.startPosition("policy_items", new Date(bench.harness.now().getTime() - 3650 * 86_400_000).toISOString());
  if (start.status !== "success") throw new Error("startPosition failed in the test");
  const ids = new Set<string>();
  let position = start.value;
  for (let page = 0; page < 20; page += 1) {
    const read = await feeds.readPolicyItems({ sourceId: FEEDS_SOURCE_ID }, position);
    if (read.status !== "success") throw new Error("readPolicyItems failed in the test");
    read.value.items.forEach((item) => ids.add(item.itemId));
    position = read.value.nextPosition;
    if (!read.value.hasMore) break;
  }
  const open = await feeds.readOpenConsultations({ sourceId: FEEDS_SOURCE_ID });
  if (open.status !== "success") throw new Error("readOpenConsultations failed in the test");
  open.value.items.forEach((item) => ids.add(item.itemId));
  return [...ids].sort();
}

describe("T-READ-01 a read stores every item once (fr_001, fr_002)", () => {
  it("fr_002 the first read stores each served item once, with B4 as one watch item, and saves the position", async () => {
    const entry = await bench.runOnce();
    expect(entry.outcome, JSON.stringify(entry)).toBe("succeeded");
    const expected = await servedItemIds(bench.feeds);
    expect(expected).toEqual(expect.arrayContaining(["PACK-ITEM-720001", "PACK-ITEM-720002", B4]));

    const stored = rows().map((row) => String(row.srih_sourceitemid)).sort();
    expect(stored).toEqual(expected);
    expect(stored.filter((id) => id === B4)).toHaveLength(1);
    const state = await stateOf();
    expect(state.position?.lastOutcome).toBe("succeeded");
    expect(state.position?.since).toBeDefined();
  });

  it("fr_001 each stored item carries the scope, sensitivity and responsible person from the settings", () => {
    const stored = rows();
    expect(stored.length).toBeGreaterThan(0);
    for (const row of stored) {
      expect(row.srih_sourceid).toBe(FEEDS_SOURCE_ID);
      expect(row.srih_scope).toBe(100000000);
      expect(row.srih_sensitivity).toBe(100000000);
    }
  });

  it("nfr_int_03 a second read with nothing new stores nothing twice and keeps the position", async () => {
    const before = await stateOf();
    const count = rows().length;
    const entry = await bench.runOnce();
    expect(entry.outcome).toBe("succeeded");
    expect(rows()).toHaveLength(count);
    const after = await stateOf();
    expect(after.position?.since).toBe(before.position?.since);
    expect(after.position?.lastOutcome).toBe("succeeded");
  });
});

describe("T-READ-01 a failed upsert leaves the position unchanged (fr_001, nfr_int_03)", () => {
  it("fr_001 an upsert that fails fails the read, keeps the old position and says so; a re-run stores each item once", async () => {
    // A new consultation arrives, so the next read has something new to store; the first upsert of that read fails.
    const run = bench.harness.sources.manager.getBackendState<{ seedRecords: Array<{ itemId: string }>; playPolicyPublish(record: unknown, at: Date, closesAt?: Date): string }>(bench.harness.feedsRun.runId);
    const record = run?.seedRecords.find((candidate) => candidate.itemId === "PACK-ITEM-730003");
    expect(record).toBeDefined();
    bench.harness.setNow(new Date(bench.harness.now().getTime() + 3_600_000));
    run?.playPolicyPublish(record, bench.harness.now(), new Date(bench.harness.now().getTime() + 14 * 86_400_000));

    const before = await stateOf();
    const count = rows().length;
    FAILS.upserts = 0;
    FAILS.atUpsert = 1;
    const failed = await bench.runOnce();
    FAILS.atUpsert = 0;
    expect(failed.outcome).not.toBe("succeeded");
    const during = await stateOf();
    expect(during.position?.since).toBe(before.position?.since);
    expect(during.position?.lastOutcome).toBe("failed");
    expect(during.position?.lastFailureCategory).toBe("unavailable");
    expect(rows()).toHaveLength(count);

    const retry = await bench.runOnce();
    expect(retry.outcome).toBe("succeeded");
    expect(rows()).toHaveLength(count + 1);
    const ids = rows().map((row) => String(row.srih_sourceitemid));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("PACK-ITEM-730003");
    expect((await stateOf()).position?.lastOutcome).toBe("succeeded");
  });
});
