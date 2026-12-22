// F-045 T072 (T-RCP-08, T-SPEED-03, T-SPEED-04; FR-010, DEC-F045-07, ADR-F045-04): how many CON-16 calls a request may make.
//   - The cap is on calls, not rows: one list request makes at most 10 portal calls however many rows or receipts there are. A receipt past the cap is not
//     read and shows its stored status and stored time with `receiptCheck: not_checked`. A list row shows at most its first 10 receipts.
//   - The item page makes one call per receipt, at most 20, in the started system (one credential).
//   - In a showcase run with one active engine run (k = 1) a receipt costs at most 1 + k tries, which are counted apart; the list's cap still counts every try.
import { afterAll, describe, expect, it } from "vitest";
import {
  B4_RECEIPT, B4_SECOND_RECEIPT, B4_SOURCE_ITEM, OTHER_CONSULTATION_RECEIPT, OTHER_CONSULTATION_SOURCE_ITEM, startReceiptBench, type ReceiptBench,
} from "../../helpers/policy-watch-receipt-bench";

interface ReceiptShown { receiptId?: string; status: string; lastCheckedAt: string; receiptCheck: string }
interface ListRow { id: string; sourceItemId?: string; receipts?: ReceiptShown[] }

const MOST_CALLS_PER_LIST = 10;
const listedReceipts = (body: unknown): ReceiptShown[] => (body as { items: ListRow[] }).items.flatMap((row) => row.receipts ?? []);
const MINUTE = 60_000;

describe("T-RCP-08, T-SPEED-03 a list of rows holding 12 receipts in all makes at most 10 portal calls (fr_010)", () => {
  let rb: ReceiptBench | undefined;
  afterAll(async () => { await rb?.close(); });

  it("fr_010 reads the first 10 receipts in row order; the other two show their stored status and time as `not_checked`", async () => {
    rb = await startReceiptBench();
    const b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    const other = rb.hubItemOf(OTHER_CONSULTATION_SOURCE_ITEM);
    const b4Receipts = [B4_RECEIPT, B4_SECOND_RECEIPT, ...(await Promise.all([1, 2, 3, 4].map(() => rb!.lodgeByHand(B4_SOURCE_ITEM))))];
    const otherReceipts = [OTHER_CONSULTATION_RECEIPT, ...(await Promise.all([1, 2, 3, 4, 5].map(() => rb!.lodgeByHand(OTHER_CONSULTATION_SOURCE_ITEM))))];
    for (const receipt of b4Receipts) expect((await rb.record(rb.lead, b4, receipt)).status).toBe(200);
    for (const receipt of otherReceipts) expect((await rb.record(rb.lead, other, receipt)).status).toBe(200);
    expect(rb.receiptRows()).toHaveLength(12);

    rb.bench.advance(MINUTE);
    const before = rb.portalReads().length;
    const writesBefore = rb.receiptRows().map((row) => JSON.stringify(row));
    const reply = await rb.list(rb.lead);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    expect(reply.contractProblems).toEqual([]);

    expect(rb.portalReads().length - before).toBe(MOST_CALLS_PER_LIST);
    const shown = listedReceipts(reply.body);
    expect(shown).toHaveLength(12);
    expect(shown.filter((receipt) => receipt.receiptCheck === "fresh")).toHaveLength(10);
    const notChecked = shown.filter((receipt) => receipt.receiptCheck === "not_checked");
    expect(notChecked).toHaveLength(2);
    // A receipt that was not read shows what was stored, with the time that was stored (recorded a minute ago), never the current time.
    for (const receipt of notChecked) expect(Date.parse(receipt.lastCheckedAt)).toBe(rb.bench.harness.now().getTime() - MINUTE);
    // The list never stores: no receipt row changed.
    expect(rb.receiptRows().map((row) => JSON.stringify(row))).toEqual(writesBefore);
  }, 120_000);

  it("fr_010 an Executive's list shows no receipt id on any row", async () => {
    const reply = await rb!.list(rb!.executive);
    expect(reply.status).toBe(200);
    expect(JSON.stringify(reply.body)).not.toContain("RCPT-");
  });
});

describe("T-RCP-08, T-SPEED-03 a row that holds 12 receipts lists at most 10 and the item page lists all 12 (fr_010)", () => {
  let rb: ReceiptBench | undefined;
  afterAll(async () => { await rb?.close(); });

  it("fr_010 the list makes at most 10 calls and the row shows 10 receipts; the item page makes one call per receipt (12) with the one credential", async () => {
    rb = await startReceiptBench();
    const b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    const receipts = [B4_RECEIPT, B4_SECOND_RECEIPT, ...(await Promise.all(Array.from({ length: 10 }, () => rb!.lodgeByHand(B4_SOURCE_ITEM))))];
    for (const receipt of receipts) expect((await rb.record(rb.lead, b4, receipt)).status).toBe(200);

    rb.bench.advance(MINUTE);
    let before = rb.portalReads().length;
    const list = await rb.list(rb.lead, { kind: "consultation" });
    expect(list.status).toBe(200);
    expect(rb.portalReads().length - before).toBeLessThanOrEqual(MOST_CALLS_PER_LIST);
    const row = (list.body as { items: ListRow[] }).items.find((item) => item.id === b4)!;
    expect(row.receipts).toHaveLength(10);

    before = rb.portalReads().length;
    const page = await rb.open(rb.lead, b4);
    expect(page.status).toBe(200);
    expect(page.contractProblems).toEqual([]);
    expect(rb.portalReads().length - before).toBe(12);
    expect((page.body as { receipts: ReceiptShown[] }).receipts).toHaveLength(12);
  }, 120_000);
});

describe("T-SPEED-04 in a showcase run with one active engine run a receipt costs at most 1 + k tries (ADR-F045-04, k = 1)", () => {
  let rb: ReceiptBench | undefined;
  afterAll(async () => { await rb?.close(); });

  it("fr_010 a receipt the started system's portal holds is read once; one only the engine run's portal holds is read twice, counted apart", async () => {
    rb = await startReceiptBench({ engineRunsAtPortal: 1 });
    const b4 = rb.hubItemOf(B4_SOURCE_ITEM);
    const [startedRun, engineRun] = [rb.bench.harness.portalRun, rb.bench.harness.engineRuns[0]];
    const engineOnly = await rb.lodgeByHand(B4_SOURCE_ITEM, engineRun);

    const heldByStarted = await rb.record(rb.lead, b4, B4_RECEIPT);
    expect(heldByStarted.status).toBe(200);
    expect([rb.portalReads(startedRun).length, rb.portalReads(engineRun).length]).toEqual([1, 0]);

    const onlyAtEngine = await rb.record(rb.lead, b4, engineOnly);
    expect(onlyAtEngine.status, JSON.stringify(onlyAtEngine.body)).toBe(200);
    // One try at the started system's portal (not found there), then one at the engine run's, which holds it.
    expect([rb.portalReads(startedRun).length, rb.portalReads(engineRun).length]).toEqual([2, 1]);

    rb.bench.advance(MINUTE);
    const startBefore = rb.portalReads(startedRun).length;
    const engineBefore = rb.portalReads(engineRun).length;
    const page = await rb.open(rb.lead, b4);
    expect(page.status).toBe(200);
    expect((page.body as { receipts: ReceiptShown[] }).receipts.map((receipt) => receipt.receiptCheck)).toEqual(["fresh", "fresh"]);
    const tries = rb.portalReads(startedRun).length - startBefore + (rb.portalReads(engineRun).length - engineBefore);
    expect(tries).toBeLessThanOrEqual(2 * (1 + 1));
    expect(tries).toBe(3);

    // The list's cap of 10 counts every try, so it holds in a showcase too.
    const listBefore = rb.portalReads(startedRun).length + rb.portalReads(engineRun).length;
    expect((await rb.list(rb.lead)).status).toBe(200);
    expect(rb.portalReads(startedRun).length + rb.portalReads(engineRun).length - listBefore).toBeLessThanOrEqual(MOST_CALLS_PER_LIST);
  }, 120_000);
});
