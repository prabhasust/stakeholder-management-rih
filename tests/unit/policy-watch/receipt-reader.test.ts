// F-045 T068 (FR-010, NFR-SEC-A11, US3-7; T-RCP-UNIT-01): `readReceiptForViewer` reads a receipt only for a caller who was first shown to
// be able to open the consultation (a `DecidedSight`, which only `decidedSightFor` makes, from a read as that caller), and turns every
// portal failure into one of four words. The receipt id is in no error text and no log line.
import { describe, expect, it, vi } from "vitest";
import type { ConsultationPortalPort, SubmissionReceipt } from "../../../connectors/public-sources/port";
import type { ConnectorResult } from "../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../connectors/shared/types";
import { decidedSightFor, readReceiptForViewer } from "../../../services/bff/src/policy-watch/receipt-reader";

const RECEIPT_ID = "RCPT-ABCD1234";
const CONTEXT = { sourceId: "SYS-023" };
const RECEIPT: SubmissionReceipt = { receiptId: RECEIPT_ID, lodgedAt: "2026-12-01T01:00:00Z", status: "received", consultationItemId: "PACK-ITEM-730001", consultationTitle: "SIMULATED Consultation" };

const failure = (category: SharedErrorCategory): ConnectorResult<SubmissionReceipt> => ({ status: "failure", operation: "readSubmissionReceipt", error: { category, retryable: false }, durationMilliseconds: 0, retryCount: 0 });
const portalAnswering = (result: ConnectorResult<SubmissionReceipt>): ConsultationPortalPort => ({
  readSubmissionReceipt: vi.fn(async () => result), health: () => ({ status: "ready", mode: "simulated", sourceIds: ["SYS-023"] }), capabilities: () => ["readSubmissionReceipt"],
});
const reading = (value: Record<string, unknown> | undefined, ok = true) => ({ readOne: vi.fn(async () => (ok ? { ok: true as const, value } : { ok: false as const, failure: { category: "unavailable" } })) });

async function aSight() {
  const sight = await decidedSightFor(reading({ id: "item-1" }) as never, "item-1");
  if (sight === undefined) throw new Error("the test reader should have given sight");
  return sight;
}

describe("T068 receipt reader", () => {
  it("US3-7 gives a sight only when the caller's own read found the item", async () => {
    expect(await decidedSightFor(reading({ id: "item-1" }) as never, "item-1")).toBeDefined();
    expect(await decidedSightFor(reading(undefined) as never, "item-1")).toBeUndefined();
    expect(await decidedSightFor(reading(undefined, false) as never, "item-1")).toBeUndefined();
  });

  it("needs a DecidedSight by type", async () => {
    const portal = portalAnswering({ status: "success", operation: "readSubmissionReceipt", value: RECEIPT, durationMilliseconds: 0, retryCount: 0 });
    // @ts-expect-error a receipt is not read without a sight
    void readReceiptForViewer(undefined, RECEIPT_ID, portal, CONTEXT).catch(() => undefined);
    // @ts-expect-error a made-up value is not a sight
    void readReceiptForViewer({ itemId: "item-1" }, RECEIPT_ID, portal, CONTEXT).catch(() => undefined);
    expect(await readReceiptForViewer(await aSight(), RECEIPT_ID, portal, CONTEXT)).toEqual({ kind: "fresh", receipt: RECEIPT });
  });

  it.each([
    ["throttled", "busy"], ["timeout", "slow"], ["unavailable", "unavailable"], ["bad_data", "bad_reply"],
    ["not_allowed", "unavailable"], ["unauthorised", "unavailable"], ["forbidden", "unavailable"],
  ] as const)("maps a portal %s to %s", async (category, word) => {
    const read = await readReceiptForViewer(await aSight(), RECEIPT_ID, portalAnswering(failure(category as SharedErrorCategory)), CONTEXT);
    expect(read).toEqual({ kind: "failed", failureKind: word });
  });

  it("maps not_found to not_found, which is not a failure", async () => {
    expect(await readReceiptForViewer(await aSight(), RECEIPT_ID, portalAnswering(failure("not_found")), CONTEXT)).toEqual({ kind: "not_found" });
  });

  it("keeps the receipt id out of every result and every log line", async () => {
    const lines: string[] = [];
    const spies = [vi.spyOn(console, "log"), vi.spyOn(console, "error"), vi.spyOn(console, "warn")].map((spy) => spy.mockImplementation((...parts: unknown[]) => { lines.push(parts.join(" ")); }));
    for (const category of ["throttled", "timeout", "unavailable", "bad_data", "not_found", "forbidden"] as const) {
      const read = await readReceiptForViewer(await aSight(), RECEIPT_ID, portalAnswering(failure(category as SharedErrorCategory)), CONTEXT);
      expect(JSON.stringify(read)).not.toContain(RECEIPT_ID);
    }
    for (const spy of spies) spy.mockRestore();
    expect(lines.join("\n")).not.toContain(RECEIPT_ID);
  });
});
