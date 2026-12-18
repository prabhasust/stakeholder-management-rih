// F-045 T069 to T074 (FR-010, FR-011, FR-012; US3): what every receipt test starts from. It runs the watch read once (so the pack's items
// are stored), then gives the three kinds of user, the in-process doors, the portal mock's log and a way to change a status at the portal
// the way a person at the portal would (a test persona; the hub never does this). Test-only.
import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import type { ConsultationPortalPort } from "../../connectors/public-sources/port";
import { createFailureResult } from "../../connectors/shared/result";
import type { SharedErrorCategory } from "../../connectors/shared/types";
import { startJobBench, type BenchOptions, type JobBench } from "./policy-watch-job";
import { SEEDED_LODGER_ID, TEST_PERSONA_ID, type SourceRun } from "./public-sources-harness";
import type { DoorReply } from "./policy-watch-harness";

/** The consultation B4 of the pack, and the receipts the portal seed holds for it and for another consultation. */
export const B4_SOURCE_ITEM = "PACK-ITEM-730001";
export const OTHER_CONSULTATION_SOURCE_ITEM = "PACK-ITEM-730004";
export const B4_RECEIPT = "RCPT-740001XX";
export const B4_SECOND_RECEIPT = "RCPT-740002XX";
export const OTHER_CONSULTATION_RECEIPT = "RCPT-740004XX";
export const UNKNOWN_RECEIPT = "RCPT-ZZ000000";
export const POLICY_ITEM_SOURCE_ITEM = "PACK-ITEM-720001";

interface KeyUser { hubUserId: string; mayAct?: boolean }

export interface ReceiptBench {
  bench: JobBench;
  /** A seeded S&E Lead and a Data Steward (the Q4 right), and a user who may open the item but not act (an Executive). */
  lead: string;
  steward: string;
  executive: string;
  hubItemOf(sourceItemId: string): string;
  /** Records a receipt on an item, as a user. */
  record(user: string, itemId: string, receiptId: unknown, key?: string): Promise<DoorReply>;
  open(user: string, itemId: string): Promise<DoorReply>;
  list(user: string, query?: Record<string, string>): Promise<DoorReply>;
  /** The reads of a receipt the portal mock logged (a path with a receipt in it), oldest first. */
  portalReads(run?: SourceRun): Array<{ method: string; path: string; origin: string; persona: string }>;
  /** A person lodges a submission by hand at the portal (the hub never does), and the new receipt id is given back. */
  lodgeByHand(consultationSourceItemId: string, run?: SourceRun): Promise<string>;
  /** Every request the portal mock logged that is not a read of one receipt. */
  portalOtherRequests(): Array<{ method: string; path: string; origin: string }>;
  receiptRows(): Array<Record<string, unknown>>;
  /** The access-log entries one request wrote, as `outcome detail`. */
  entriesOf(requestId: string): string[];
  /**
   * Makes every CON-16 read answer with this failure category (no call reaches the portal) until it is set to undefined. The real
   * retry waits of the connector (up to 45 seconds) are covered by F-037's own tests, so they are not repeated here.
   */
  failPortalWith(category: SharedErrorCategory | undefined): void;
  /** A person at the portal moves a status forward. */
  changeAtPortal(receiptId: string, status: "under_review" | "closed", run?: SourceRun): Promise<void>;
  close(): Promise<void>;
}

export async function startReceiptBench(options: BenchOptions = {}): Promise<ReceiptBench> {
  const injected: { category?: SharedErrorCategory } = {};
  const withFailures = (port: ConsultationPortalPort): ConsultationPortalPort => ({
    health: () => port.health(),
    capabilities: () => port.capabilities(),
    readSubmissionReceipt: async (context, receiptId) =>
      injected.category === undefined ? port.readSubmissionReceipt(context, receiptId)
        : createFailureResult({ operation: "readSubmissionReceipt", category: injected.category, durationMilliseconds: 1, retryCount: 0 }),
  });
  const bench = await startJobBench({ ...options, wrapPortal: (port) => withFailures(options.wrapPortal ? options.wrapPortal(port) : port) });
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  const { harness } = bench;
  const mock = harness.records.running;
  const users = harness.answerKey().entries[0].users as KeyUser[];
  const rows = (entitySet: string) => mock.mock.readRows(mock.run.runId, entitySet);
  const send = (user: string, method: string, path: string, extra: Parameters<typeof harness.callDoor>[3]) => harness.callDoor(user, method, path, extra);
  return {
    bench,
    lead: users.filter((user) => user.mayAct)[0].hubUserId,
    steward: users.filter((user) => user.mayAct)[1].hubUserId,
    executive: users.find((user) => !user.mayAct)!.hubUserId,
    hubItemOf: (sourceItemId) => String(rows("srih_watchitems").find((row) => row.srih_sourceitemid === sourceItemId)!.srih_watchitemid),
    record: (user, itemId, receiptId, key = randomUUID()) => send(user, "POST", `/items/${itemId}/receipts`, { body: { receiptId }, headers: { idempotencyKey: key } }),
    open: (user, itemId) => send(user, "GET", `/items/${itemId}`, {}),
    list: (user, query = {}) => send(user, "GET", "/items", { query }),
    portalReads: (run = harness.portalRun) => harness.sources.portalMock.requestLog(run.runId)
      .filter((entry) => entry.method === "GET" && entry.path === "/gov/submissions/{receiptId}")
      .map((entry) => ({ method: entry.method, path: entry.path, origin: entry.origin, persona: entry.persona })),
    async lodgeByHand(consultationSourceItemId, run = harness.portalRun) {
      const reply = await harness.sources.call(run, "POST", "/gov/submissions", run.token(SEEDED_LODGER_ID), {
        body: { consultationItemId: consultationSourceItemId, text: "We ask for a longer reply period. SIMULATED DATA – NOT A REAL COMMUNICATION" },
        headers: { "Idempotency-Key": randomUUID() },
      });
      expect(reply.status).toBe(201);
      return (reply.body as { receiptId: string }).receiptId;
    },
    portalOtherRequests: () => harness.sources.portalMock.requestLog(harness.portalRun.runId)
      .filter((entry) => !(entry.method === "GET" && entry.path === "/gov/submissions/{receiptId}"))
      .map((entry) => ({ method: entry.method, path: entry.path, origin: entry.origin })),
    receiptRows: () => rows("srih_watchreceipts"),
    entriesOf: (requestId) => rows("srih_accesslogentries").filter((row) => row.srih_requestid === requestId).map((row) => `${row.srih_outcome} ${row.srih_detail}`),
    failPortalWith(category) { injected.category = category; },
    async changeAtPortal(receiptId, status, run = harness.portalRun) {
      const reply = await harness.sources.call(run, "PUT", `/gov/submissions/${receiptId}/status`, run.token(TEST_PERSONA_ID), { body: { status } });
      expect(reply.status).toBe(204);
    },
    close: () => bench.close(),
  };
}
