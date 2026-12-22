// F-045 T070 (T-RCP-04, T-RCP-07; FR-010, FR-012, SIM-CON-08, US3-4, US4-6): a status changed at the portal is shown at the next opening of the item.
// A Q4 viewer also stores it (one `receiptStatusStored` entry); an Executive sees it fresh with `statusStored: false`, nothing stored and no receipt
// id (DEC-F045-08). When the portal cannot be read the stored status and its time are kept, the page is still 200, and `receiptCheck` is `failed`
// with a failure word, so the page never turns into an error page.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { B4_RECEIPT, B4_SOURCE_ITEM, startReceiptBench, type ReceiptBench } from "../../helpers/policy-watch-receipt-bench";

interface ReceiptShown {
  receiptId?: string; lodgedAt: string; status: string; lastCheckedAt: string; receiptCheck: string; failureKind?: string; statusStored?: boolean; statusNote?: string;
}
const MINUTE = 60_000;

describe("T-RCP-04, T-RCP-07 a status changed at the portal, and a portal that cannot be read (fr_010, fr_012)", () => {
  let rb: ReceiptBench;
  let b4: string;
  const shownTo = async (user: string): Promise<{ receipt: ReceiptShown; requestId: string }> => {
    const reply = await rb.open(user, b4);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    return { receipt: (reply.body as { receipts: ReceiptShown[] }).receipts[0], requestId: reply.requestId };
  };
  const stored = () => rb.receiptRows()[0] as { srih_status: string; srih_lastcheckedat: string };

  beforeAll(async () => {
    rb = await startReceiptBench();
    b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    expect((await rb.record(rb.lead, b4, B4_RECEIPT)).status).toBe(200);
  }, 120_000);
  afterAll(async () => { await rb?.close(); });

  it("us3_4 an Executive opening after the change sees the new status, fresh, not stored, with no receipt id, and nothing is written", async () => {
    await rb.changeAtPortal(B4_RECEIPT, "closed");
    rb.bench.advance(MINUTE);
    const before = { ...stored() };
    const { receipt, requestId } = await shownTo(rb.executive);
    expect(receipt).toMatchObject({ status: "closed", receiptCheck: "fresh", statusStored: false });
    expect(receipt.receiptId).toBeUndefined();
    expect(receipt.statusNote).toBeUndefined();
    expect(receipt.lastCheckedAt).toBe(rb.bench.harness.now().toISOString());
    expect(stored()).toEqual(before);
    expect(rb.entriesOf(requestId)).toEqual([]);
  });

  it("us3_4 the next Q4 user to open stores the new status once, with one receiptStatusStored entry written before the store", async () => {
    const { receipt, requestId } = await shownTo(rb.steward);
    expect(receipt).toMatchObject({ status: "closed", receiptCheck: "fresh", statusStored: true, receiptId: B4_RECEIPT });
    expect(stored()).toMatchObject({ srih_status: "closed", srih_lastcheckedat: rb.bench.harness.now().toISOString() });
    expect(rb.entriesOf(requestId)).toEqual([`allowed door=receiptStatusStored;requestId=${requestId}`]);
  });

  // The categories CON-16 gives, and the word the page shows for each (contracts/policy-watch-ports.md section 4).
  it.each([
    ["throttled", "busy"], ["timeout", "slow"], ["unavailable", "unavailable"], ["bad_data", "bad_reply"], ["forbidden", "unavailable"],
  ] as const)("us4_6 a portal that answers %s keeps the stored status and time, shows `failed` with the word %s, and the page is still 200", async (category, word) => {
    rb.bench.advance(10 * MINUTE);
    const before = { ...stored() };
    rb.failPortalWith(category);
    try {
      for (const user of [rb.lead, rb.executive]) {
        const { receipt, requestId } = await shownTo(user);
        expect(receipt).toMatchObject({ status: before.srih_status, lastCheckedAt: before.srih_lastcheckedat, receiptCheck: "failed", failureKind: word });
        expect(receipt.statusStored).not.toBe(true);
        expect(rb.entriesOf(requestId)).toEqual([]);
      }
    } finally {
      rb.failPortalWith(undefined);
    }
    expect(stored()).toEqual(before);
  });

  it("us4_6 the real mock in bad_data mode gives the same: the stored status is kept and the word is bad_reply", async () => {
    rb.bench.advance(10 * MINUTE);
    const before = { ...stored() };
    rb.bench.harness.sources.setFault(rb.bench.harness.portalRun, "bad_data");
    try {
      const { receipt } = await shownTo(rb.lead);
      expect(receipt).toMatchObject({ status: "closed", receiptCheck: "failed", failureKind: "bad_reply", lastCheckedAt: before.srih_lastcheckedat });
    } finally {
      rb.bench.harness.sources.setFault(rb.bench.harness.portalRun, "none");
    }
    expect(stored()).toEqual(before);
  });

  it("us4_6 after the portal recovers the next opening reads it again", async () => {
    const { receipt } = await shownTo(rb.lead);
    expect(receipt).toMatchObject({ status: "closed", receiptCheck: "fresh" });
  });
});
