// F-045 T073 (T-RCP-09, T-RCP-10, T-RCP-11; FR-010, FR-014, DEC-F045-22, DEC-F045-04): when `getWatchItem` stores a refreshed receipt status.
//   - Only for a viewer with the Q4 right, and only when the status differs from the stored one or the stored time is at least 5 minutes old, so a replayed or
//     prefetched GET stores nothing in between and writes no log entry.
//   - The `receiptStatusStored` entry is written first. If it cannot be, or the store fails, the page is still 200 with the fresh status, `statusStored: false`
//     and a `statusNote`, and the stored status and time stay as they were.
//   - `listWatchItems` never stores and never writes to the log, even for a Q4 user and with every status changed.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createFailureResult } from "../../../connectors/shared/result";
import { B4_RECEIPT, B4_SOURCE_ITEM, startReceiptBench, type ReceiptBench } from "../../helpers/policy-watch-receipt-bench";

interface ReceiptShown { status: string; lastCheckedAt: string; receiptCheck: string; statusStored?: boolean; statusNote?: string }
const MINUTE = 60_000;
// Twenty openings each make several store requests and a portal call, so they take longer than the default 5 seconds.
vi.setConfig({ testTimeout: 60_000 });
const STATUS_NOT_SAVED = "This is the latest status. We could not save it just now, so nothing else was changed.";

describe("T-RCP-09, T-RCP-10, T-RCP-11 when a refreshed status is stored (fr_010, fr_014)", () => {
  let rb: ReceiptBench;
  let b4: string;
  const inject = { failReceiptUpdate: false };
  const stored = () => rb.receiptRows()[0] as { srih_status: string; srih_lastcheckedat: string };
  /** How many `receiptStatusStored` entries the access log holds. */
  const storedEntries = () => rb.bench.harness.records.running.mock.readRows(rb.bench.harness.records.running.run.runId, "srih_accesslogentries")
    .filter((row) => String(row.srih_detail).startsWith("door=receiptStatusStored")).length;
  const openAs = async (user: string) => (await rb.open(user, b4)).body as { receipts: ReceiptShown[] };

  beforeAll(async () => {
    rb = await startReceiptBench({
      wrapGateway: (gateway) => ({
        forUser(user, requestIdentifier) {
          const store = gateway.forUser(user, requestIdentifier);
          return {
            ...store,
            async updateRecord(table, id, version, fields) {
              if (table === "watch-receipt" && inject.failReceiptUpdate) return createFailureResult({ operation: "updateRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
              return store.updateRecord(table, id, version, fields);
            },
          };
        },
      }),
    });
    b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    expect((await rb.record(rb.lead, b4, B4_RECEIPT)).status).toBe(200);
  }, 120_000);
  afterAll(async () => { await rb?.close(); });

  it("fr_010 T-RCP-09: 20 openings within 5 minutes with the status unchanged store nothing and write no `receiptStatusStored` entry", async () => {
    rb.bench.advance(MINUTE);
    const before = { ...stored() };
    for (let opening = 0; opening < 20; opening += 1) {
      const [receipt] = (await openAs(rb.lead)).receipts;
      expect(receipt).toMatchObject({ receiptCheck: "fresh", statusStored: false, status: "under_review" });
    }
    expect(stored()).toEqual(before);
    expect(storedEntries()).toBe(0);
  });

  it("fr_010 T-RCP-10: after a change at the portal, 20 openings store once and log once", async () => {
    await rb.changeAtPortal(B4_RECEIPT, "closed");
    rb.bench.advance(MINUTE);
    const results: Array<boolean | undefined> = [];
    for (let opening = 0; opening < 20; opening += 1) results.push((await openAs(rb.lead)).receipts[0].statusStored);
    expect(results.filter((storedNow) => storedNow === true)).toHaveLength(1);
    expect(results[0]).toBe(true);
    expect(stored().srih_status).toBe("closed");
    expect(storedEntries()).toBe(1);
  });

  it("fr_010 T-RCP-10: once the test clock passes 5 minutes, one more opening stores (the time is refreshed) and logs once more", async () => {
    rb.bench.advance(5 * MINUTE);
    const [first] = (await openAs(rb.lead)).receipts;
    expect(first.statusStored).toBe(true);
    expect(stored().srih_lastcheckedat).toBe(rb.bench.harness.now().toISOString());
    const [second] = (await openAs(rb.lead)).receipts;
    expect(second.statusStored).toBe(false);
    expect(storedEntries()).toBe(2);
  });

  it("fr_014 T-RCP-11: when the access log cannot be written, the page is 200 with the fresh status, statusStored false and a note; nothing is stored", async () => {
    rb.bench.advance(6 * MINUTE);
    const before = { ...stored() };
    const entries = storedEntries();
    rb.bench.harness.setAccessLogDown(true);
    try {
      const reply = await rb.open(rb.lead, b4);
      expect(reply.status).toBe(200);
      expect(reply.contractProblems).toEqual([]);
      const [receipt] = (reply.body as { receipts: ReceiptShown[] }).receipts;
      expect(receipt).toMatchObject({ status: "closed", receiptCheck: "fresh", statusStored: false, statusNote: STATUS_NOT_SAVED });
      expect(receipt.statusNote).not.toContain("RCPT-");
    } finally {
      rb.bench.harness.setAccessLogDown(false);
    }
    expect(stored()).toEqual(before);
    expect(storedEntries()).toBe(entries);
  });

  it("fr_014 T-RCP-11: when the store fails after the entry is written, the page is 200 with the same note and the stored status and time are unchanged", async () => {
    const before = { ...stored() };
    inject.failReceiptUpdate = true;
    try {
      const reply = await rb.open(rb.lead, b4);
      expect(reply.status).toBe(200);
      const [receipt] = (reply.body as { receipts: ReceiptShown[] }).receipts;
      expect(receipt).toMatchObject({ status: "closed", statusStored: false, statusNote: STATUS_NOT_SAVED });
    } finally {
      inject.failReceiptUpdate = false;
    }
    expect(stored()).toEqual(before);
  });

  it("fr_010 T-RCP-11: an Executive never stores and gets no note, however old the stored time is", async () => {
    rb.bench.advance(30 * MINUTE);
    const before = { ...stored() };
    const entries = storedEntries();
    const [receipt] = (await openAs(rb.executive)).receipts;
    expect(receipt).toMatchObject({ receiptCheck: "fresh", statusStored: false });
    expect(receipt.statusNote).toBeUndefined();
    expect(stored()).toEqual(before);
    expect(storedEntries()).toBe(entries);
  });

  it("fr_010 T-RCP-11: a list by a Q4 user, with the stored status out of date, makes 0 writes to the receipt table and 0 log writes", async () => {
    rb.bench.advance(30 * MINUTE);
    const rows = rb.receiptRows().map((row) => JSON.stringify(row));
    const logRows = rb.bench.harness.records.running.mock.readRows(rb.bench.harness.records.running.run.runId, "srih_accesslogentries").length;
    const reply = await rb.list(rb.lead);
    expect(reply.status).toBe(200);
    expect(JSON.stringify(reply.body)).toContain("\"statusStored\":false");
    expect(rb.receiptRows().map((row) => JSON.stringify(row))).toEqual(rows);
    expect(rb.bench.harness.records.running.mock.readRows(rb.bench.harness.records.running.run.runId, "srih_accesslogentries")).toHaveLength(logRows);
  });
});
