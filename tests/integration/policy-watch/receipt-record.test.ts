// F-045 T069 (T-RCP-01, T-RCP-02, T-RCP-03, T-RCP-05; FR-010, FR-014, SIM-CON-04, US3-1, US3-2, US3-3, US3-6): a Q4 user records the receipt of a
// submission lodged by hand at the portal. The hub reads that receipt through CON-16 as the signed-in user, checks it is for this consultation, stores
// it, writes one access-log entry, and shows the receipt id to Q4 roles only. A wrong form, an unknown receipt and a receipt of another consultation
// are each refused in a way a person can read, with nothing stored and the typed text never repeated.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  B4_RECEIPT, B4_SECOND_RECEIPT, B4_SOURCE_ITEM, OTHER_CONSULTATION_RECEIPT, POLICY_ITEM_SOURCE_ITEM, UNKNOWN_RECEIPT, startReceiptBench, type ReceiptBench,
} from "../../helpers/policy-watch-receipt-bench";

// The wrong forms of the pack's list (answer key case `wrong-form-receipt-ids`); each must be refused before any call to the portal.
const WRONG_FORMS = [
  "Alex Example", "SIMULATED DATA – Consultation on metering and tariff changes", "ISS-0042", "", "RCPT-9Z8Y7X6", "RCPT-9Z8Y7X6WV", "RCPT-9Z8Y7x6W",
  "RCPT-9Z8Y7X6W\n",
];

interface ReceiptShown { receiptId?: string; lodgedAt: string; status: string; lastCheckedAt: string; receiptCheck: string; statusStored?: boolean }

describe("T-RCP-01, T-RCP-02, T-RCP-03, T-RCP-05 recording a receipt (fr_010)", () => {
  let rb: ReceiptBench;
  let b4: string;
  let policyItem: string;
  beforeAll(async () => {
    rb = await startReceiptBench();
    b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    policyItem = rb.hubItemOf(POLICY_ITEM_SOURCE_ITEM);
  }, 120_000);
  afterAll(async () => { await rb?.close(); });

  it("fr_010 a lodged receipt is stored with its status, lodged time and last checked time, shown to a Q4 user with its id, and logged once", async () => {
    const reply = await rb.record(rb.lead, b4, B4_RECEIPT);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const shown = (reply.body as { receipts: ReceiptShown[] }).receipts;
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({ receiptId: B4_RECEIPT, status: "under_review", receiptCheck: "fresh" });
    expect(shown[0].lodgedAt).toBe("2027-02-19T00:00:00.000Z");
    expect(shown[0].lastCheckedAt).toBe(rb.bench.harness.now().toISOString());
    const stored = rb.receiptRows();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ srih_status: "under_review", srih_receiptid: B4_RECEIPT });
    expect(rb.entriesOf(reply.requestId)).toEqual([`allowed door=receiptRecorded;requestId=${reply.requestId}`]);
    // The receipt id is in no log line: only the event word and the request id.
    expect(rb.entriesOf(reply.requestId).join(" ")).not.toContain("RCPT-");
  });

  it("fr_010 the same receipt recorded again, by anyone with the right and with a new key, is kept once and answers 200", async () => {
    const before = rb.receiptRows().length;
    const again = await rb.record(rb.steward, b4, B4_RECEIPT);
    expect(again.status).toBe(200);
    expect((again.body as { receipts: ReceiptShown[] }).receipts).toHaveLength(1);
    expect(rb.receiptRows()).toHaveLength(before);
    expect(rb.entriesOf(again.requestId)).toEqual([]);
  });

  it("us3_2 a receipt the portal does not know is 409 receipt_not_found and nothing is stored or logged as recorded", async () => {
    const before = rb.receiptRows().length;
    const reply = await rb.record(rb.lead, b4, UNKNOWN_RECEIPT);
    expect(reply.status).toBe(409);
    expect(reply.body).toMatchObject({ kind: "refused", reason: "receipt_not_found" });
    expect(JSON.stringify(reply.body)).not.toContain(UNKNOWN_RECEIPT);
    expect(rb.receiptRows()).toHaveLength(before);
    expect(rb.entriesOf(reply.requestId)).toEqual([]);
  });

  it("us3_3 a receipt of another consultation is 409 receipt_other_consultation naming that consultation's public title, and nothing is stored", async () => {
    const before = rb.receiptRows().length;
    const reply = await rb.record(rb.lead, b4, OTHER_CONSULTATION_RECEIPT);
    expect(reply.status).toBe(409);
    expect(reply.body).toMatchObject({ kind: "refused", reason: "receipt_other_consultation", receiptConsultationTitle: expect.stringContaining("distributed energy connection rules") });
    expect(JSON.stringify(reply.body)).not.toContain(OTHER_CONSULTATION_RECEIPT);
    expect(rb.receiptRows()).toHaveLength(before);
  });

  it("us3_1 a policy item takes no receipt: 409 not_a_consultation, and the portal is not asked", async () => {
    const reads = rb.portalReads().length;
    const reply = await rb.record(rb.lead, policyItem, B4_RECEIPT);
    expect(reply.status).toBe(409);
    expect(reply.body).toMatchObject({ kind: "refused", reason: "not_a_consultation" });
    expect(rb.portalReads()).toHaveLength(reads);
  });

  it.each(WRONG_FORMS)("us3_6 the wrong form %j is 400 on receiptId, makes no portal call, stores nothing and is not repeated", async (input) => {
    const reads = rb.portalReads().length;
    const before = rb.receiptRows().length;
    const reply = await rb.record(rb.lead, b4, input);
    expect(reply.status).toBe(400);
    expect(reply.body).toMatchObject({ kind: "bad_request", field: "receiptId" });
    if (input.trim().length > 0) expect(JSON.stringify(reply.body)).not.toContain(input.trim());
    expect(rb.portalReads()).toHaveLength(reads);
    expect(rb.receiptRows()).toHaveLength(before);
  });

  it("us3_6 a receipt id that is not text, or a body with another property, is 400 and nothing is sent to the portal", async () => {
    const reads = rb.portalReads().length;
    const notText = await rb.bench.harness.callDoor(rb.lead, "POST", `/items/${b4}/receipts`, { body: { receiptId: 12345678 }, headers: { idempotencyKey: "00000000-0000-4000-8000-0000000000a1" } });
    expect(notText.status).toBe(400);
    const extra = await rb.bench.harness.callDoor(rb.lead, "POST", `/items/${b4}/receipts`, { body: { receiptId: B4_RECEIPT, status: "closed" }, headers: { idempotencyKey: "00000000-0000-4000-8000-0000000000a2" } });
    expect(extra.status).toBe(400);
    expect(extra.body).toMatchObject({ field: "status" });
    expect(rb.portalReads()).toHaveLength(reads);
  });

  it("fr_010 a user without the Q4 right is refused 403 and an item the user may not open is 404, both before the portal is asked", async () => {
    const reads = rb.portalReads().length;
    expect((await rb.record(rb.executive, b4, B4_RECEIPT)).status).toBe(403);
    expect((await rb.record(rb.lead, "00000000-0000-4000-8000-00000000dead", B4_RECEIPT)).status).toBe(404);
    expect(rb.portalReads()).toHaveLength(reads);
  });

  it("fr_010 the receipt id is shown to a Q4 user and never to a user without the right (DEC-F045-08)", async () => {
    const asLead = (await rb.open(rb.lead, b4)).body as { receipts: ReceiptShown[] };
    const asExecutive = (await rb.open(rb.executive, b4)).body as { receipts: ReceiptShown[] };
    expect(asLead.receipts[0].receiptId).toBe(B4_RECEIPT);
    expect(asExecutive.receipts).toHaveLength(1);
    expect(asExecutive.receipts[0].receiptId).toBeUndefined();
    expect(JSON.stringify(asExecutive)).not.toContain("RCPT-");
  });

  it("nfr_dat_01 when the access log cannot be written a receipt is not stored and the reply is 503 log_unavailable", async () => {
    const before = rb.receiptRows().length;
    rb.bench.harness.setAccessLogDown(true);
    try {
      const reply = await rb.record(rb.lead, b4, B4_SECOND_RECEIPT);
      expect(reply.status).toBe(503);
      expect(reply.body).toMatchObject({ kind: "log_unavailable" });
    } finally {
      rb.bench.harness.setAccessLogDown(false);
    }
    expect(rb.receiptRows()).toHaveLength(before);
  });
});
