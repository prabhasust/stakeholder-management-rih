// F-045 T081 (T-FLT-01; FR-001, FR-012, NFR-INT-03, NFR-AVL-11, SIM-MCK-05, SIM-CON-05, US4-1): when the feeds cannot be read (throttled, slow, down) the watch
// read stores nothing, leaves the read position where it was, records the attempt and why it failed, and raises one support alert for the run. The list says
// when the sources were last read and that the latest read did not finish. After recovery every missed item is stored once and each suggestion shows once.
// The connector's own retry waits (up to 45 seconds) are F-037's tests; here the connector's final answer is planted at the port.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PublicFeedsPort } from "../../../connectors/public-sources/port";
import { createFailureResult } from "../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../connectors/shared/types";
import { FEEDS_SOURCE_ID } from "../../helpers/public-sources-connectors";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const HOUR = 3_600_000;
const injected: { category?: SharedErrorCategory } = {};
const failing = (port: PublicFeedsPort): PublicFeedsPort => ({
  ...port,
  readPolicyItems: async (...args) => (injected.category === undefined ? port.readPolicyItems(...args)
    : createFailureResult({ operation: "readPolicyItems", category: injected.category, durationMilliseconds: 1, retryCount: 2 })),
});

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench({ wrapFeeds: failing }); }, 120_000);
afterAll(async () => { await bench?.close(); });

const rows = () => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchitems");
const positionRow = () => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, "srih_watchreadpositions")[0];
const lead = () => (bench.harness.answerKey().entries[0].users as Array<{ hubUserId: string; mayAct?: boolean }>).find((user) => user.mayAct)!.hubUserId;
const health = async () => ((await bench.harness.callDoor(lead(), "GET", "/items")).body as { sourceHealth: { lastSuccessAt?: string; latestReadFailed: boolean } }).sourceHealth;

/** A new consultation arrives at the feeds, so the next read has something that a failed read would miss. */
function publish(sourceItemId: string): void {
  const run = bench.harness.sources.manager.getBackendState<{ seedRecords: Array<{ itemId: string }>; playPolicyPublish(record: unknown, at: Date, closesAt?: Date): string }>(bench.harness.feedsRun.runId);
  const record = run?.seedRecords.find((candidate) => candidate.itemId === sourceItemId);
  expect(record).toBeDefined();
  bench.harness.setNow(new Date(bench.harness.now().getTime() + HOUR));
  run?.playPolicyPublish(record, bench.harness.now(), new Date(bench.harness.now().getTime() + 14 * 86_400_000));
}

describe("T-FLT-01 a feeds source that struggles loses and doubles nothing (fr_001, fr_012, nfr_int_03, nfr_avl_11)", () => {
  it("fr_012 the first read works, and the list says when it last finished and that no read has failed", async () => {
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const first = await health();
    expect(first).toEqual({ lastSuccessAt: bench.harness.now().toISOString(), latestReadFailed: false });
  });

  it.each([["throttled"], ["timeout"], ["unavailable"]] as const)("us4_1 a feeds source that answers %s: nothing stored, position unchanged, the attempt and its category stored, one alert, and the list says the latest read failed", async (category) => {
    // The same consultation is published again before each failed read (a re-publish is allowed); only the first makes it new.
    publish("PACK-ITEM-730003");
    const stored = rows().length;
    const before = { ...positionRow() };
    const alerts = bench.alerts.raised.length;
    injected.category = category;
    let run;
    try { run = await bench.runOnce(); } finally { injected.category = undefined; }
    expect(run.outcome).not.toBe("succeeded");
    expect(rows()).toHaveLength(stored);
    const after = positionRow();
    expect(after.srih_since).toBe(before.srih_since);
    expect(after.srih_lastoutcome).toBe("failed");
    expect(after.srih_lastfailurecategory).toBe(category);
    expect(after.srih_lastattemptat).toBe(bench.harness.now().toISOString());
    expect(after.srih_lastsuccessat).toBe(before.srih_lastsuccessat);
    expect(bench.alerts.raised.length - alerts).toBe(1);
    expect(await health()).toEqual({ lastSuccessAt: before.srih_lastsuccessat, latestReadFailed: true });
    // The category is never shown raw: the list's reply holds no failure code.
    expect(JSON.stringify((await bench.harness.callDoor(lead(), "GET", "/items")).body)).not.toContain(category);
  });

  it("us4_1 after recovery every missed item is stored once, each suggestion shows once, and the list no longer says the read failed", async () => {
    bench.advance(HOUR);
    const stored = rows().length;
    const run = await bench.runOnce();
    expect(run.outcome).toBe("succeeded");
    const ids = rows().map((row) => String(row.srih_sourceitemid));
    expect(rows()).toHaveLength(stored + 1);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("PACK-ITEM-730003");
    const itemId = String(rows().find((row) => row.srih_sourceitemid === "PACK-ITEM-730003")!.srih_watchitemid);
    const page = (await bench.harness.callDoor(lead(), "GET", `/items/${itemId}`)).body as { suggestions: { people: Array<{ personId: string }>; issues: Array<{ issueId: string }> } };
    const shown = [...page.suggestions.people.map((entry) => entry.personId), ...page.suggestions.issues.map((entry) => entry.issueId)];
    expect(new Set(shown).size).toBe(shown.length);
    const recovered = await health();
    expect(recovered.latestReadFailed).toBe(false);
    expect(recovered.lastSuccessAt).toBe(bench.harness.now().toISOString());
    expect(positionRow().srih_sourceid).toBe(FEEDS_SOURCE_ID);
  });

  it("us4_1 a source that is down from the start stores nothing, and the first read after it recovers stores every item once", async () => {
    const fresh = await startJobBench({ wrapFeeds: failing });
    try {
      injected.category = "unavailable";
      expect((await fresh.runOnce()).outcome).not.toBe("succeeded");
      injected.category = undefined;
      const count = () => fresh.harness.records.running.mock.readRows(fresh.harness.records.running.run.runId, "srih_watchitems").length;
      expect(count()).toBe(0);
      expect((await fresh.runOnce()).outcome).toBe("succeeded");
      const ids = fresh.harness.records.running.mock.readRows(fresh.harness.records.running.run.runId, "srih_watchitems").map((row) => String(row.srih_sourceitemid));
      expect(ids.length).toBeGreaterThan(5);
      expect(new Set(ids).size).toBe(ids.length);
    } finally {
      injected.category = undefined;
      await fresh.close();
    }
  }, 120_000);
});
