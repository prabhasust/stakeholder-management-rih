// F-045 T071 (T-RCP-06; FR-001, FR-010, US3-7): a read with no signed-in user present (the interval read, a "run now", a `tick`) makes no CON-16 call for
// a receipt, and leaves the stored status and its time as they were. A later opening by a user refreshes it. There is no code path from a job to the
// portal's receipt read: `DecidedSight` needs a read as a signed-in user (receipt-reader.test.ts checks that by type).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { B4_RECEIPT, B4_SOURCE_ITEM, startReceiptBench, type ReceiptBench } from "../../helpers/policy-watch-receipt-bench";

const DAY = 24 * 60 * 60 * 1000;

describe("T-RCP-06 a read with no user present never calls the portal for a receipt (fr_001, fr_010, us3_7)", () => {
  let rb: ReceiptBench;
  let b4: string;
  const stored = () => rb.receiptRows()[0] as { srih_status: string; srih_lastcheckedat: string };

  beforeAll(async () => {
    rb = await startReceiptBench();
    b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    expect((await rb.record(rb.lead, b4, B4_RECEIPT)).status).toBe(200);
  }, 120_000);
  afterAll(async () => { await rb?.close(); });

  it("us3_7 the interval read, a run now and a tick make 0 portal calls and change neither the stored status nor its time", async () => {
    await rb.changeAtPortal(B4_RECEIPT, "closed");
    const reads = rb.portalReads().length;
    const before = { ...stored() };
    rb.bench.advance(DAY);
    expect((await (await rb.bench.runner.start(rb.bench.job, { startedBy: "schedule" })).done).outcome).toBe("succeeded");
    rb.bench.advance(DAY);
    expect((await rb.bench.runOnce()).outcome).toBe("succeeded");
    rb.bench.advance(DAY);
    const tick = await rb.bench.runner.start(rb.bench.job, { startedBy: "manual", simulatedTime: rb.bench.harness.now().toISOString(), grants: [] });
    await tick.done;
    // The one read of the portal so far is the one made when a user recorded the receipt.
    expect(reads).toBe(1);
    expect(rb.portalReads()).toHaveLength(reads);
    // The only other request in the portal log is this test's own status change (a test persona); no job wrote or asked anything else.
    expect(rb.portalOtherRequests().filter((entry) => entry.origin === "service_identity")).toEqual([]);
    expect(stored()).toEqual(before);
  });

  it("us3_7 a later opening by a user refreshes the status, which the reads without a user left alone", async () => {
    const reply = await rb.open(rb.lead, b4);
    expect((reply.body as { receipts: Array<{ status: string; statusStored: boolean }> }).receipts[0]).toMatchObject({ status: "closed", statusStored: true });
    expect(stored().srih_status).toBe("closed");
    expect(rb.portalReads()).toHaveLength(2);
  });
});
