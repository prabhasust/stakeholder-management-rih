// F-045 T039 (T-HIST-01; FR-014; data-model section 7): each watch item the read stored has exactly one change-history entry in the
// store (the event `watchItemStored`), made by the watch persona, and a read that finds nothing changed adds none. The job writes no
// access-log entry; this history is the store's own record of the job's writes.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LEAD } from "../../support/register-store-harness";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

// The store records the watch persona as its fixed writer id (the records mock's own constant).
import { POLICY_WATCH_WRITER_ID } from "../../../mocks/record-store/policy-watch-persona";

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench(); });
afterAll(async () => { await bench.close(); });

const mock = () => bench.harness.records.running.mock;
const runId = () => bench.harness.records.running.run.runId;
const idOf = (row: Record<string, unknown>) => String(row.srih_watchitemid);

/** The change history of one stored item, read as the lead (who sees every Network item). */
async function historyOf(id: string) {
  const result = await bench.harness.records.connector.readChangeHistory(bench.harness.records.as(LEAD), "watch-item", id);
  if (result.status !== "success") throw new Error("readChangeHistory failed in the test");
  return result.value;
}

describe("T-HIST-01 the store's change history of the watch read's writes (fr_014)", () => {
  it("fr_014 each stored item has exactly one entry, a create, made by the watch persona", async () => {
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const rows = mock().readRows(runId(), "srih_watchitems");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const history = await historyOf(idOf(row));
      expect(history, String(row.srih_sourceitemid)).toHaveLength(1);
      expect(history[0]).toMatchObject({ action: "create", by: POLICY_WATCH_WRITER_ID });
    }
  });

  it("fr_014 a read that changes nothing adds no entry; an item that changed gets one more", async () => {
    const before = await Promise.all(mock().readRows(runId(), "srih_watchitems").map(async (row) => (await historyOf(idOf(row))).length));
    bench.advance(3_600_000);
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const after = await Promise.all(mock().readRows(runId(), "srih_watchitems").map(async (row) => (await historyOf(idOf(row))).length));
    expect(after).toEqual(before);

    // A changed closing date is one change: one more entry for that item and none for the others.
    const state = bench.harness.sources.manager.getBackendState<{ seedRecords: Array<{ itemId: string }>; playPolicyPublish(record: unknown, at: Date, closesAt?: Date): string }>(bench.harness.feedsRun.runId);
    state?.playPolicyPublish(state.seedRecords.find((record) => record.itemId === "PACK-ITEM-730001"), bench.harness.now(), new Date(bench.harness.now().getTime() + 50 * 86_400_000));
    expect((await bench.runOnce()).outcome).toBe("succeeded");
    const rows = mock().readRows(runId(), "srih_watchitems");
    const lengths = await Promise.all(rows.map(async (row) => [String(row.srih_sourceitemid), (await historyOf(idOf(row))).length] as const));
    for (const [sourceItemId, length] of lengths) expect(length, sourceItemId).toBe(sourceItemId === "PACK-ITEM-730001" ? 2 : 1);
  });
});
