// F-045 T077 (FR-010, FR-011, FR-014, NFR-DAT-01; contracts/policy-watch-bff.openapi.yaml `recordReceipt`): a Q4 user records the receipt id of a submission a
// person lodged by hand at the portal. The hub never lodges (FR-011): the portal is only ever read.
//   1 sight and the Q4 right first (404, then 403 logged), then the Idempotency-Key and the body (400 naming `receiptId`; the typed text is never repeated);
//   2 the item must be a consultation (409 `not_a_consultation`); a receipt already recorded on it changes nothing and is 200, with no portal call;
//   3 the receipt is read at the portal for this user: unknown is 409 `receipt_not_found`, another consultation's is 409 `receipt_other_consultation` with that
//     consultation's public title, and a portal that cannot be read is 503 with nothing stored;
//   4 one create with one `receiptRecorded` entry written first (a log that cannot be written gives 503 `log_unavailable` and stores nothing).
// The receipt id is never put in a log line, a problem body or a diagnostic (DEC-F037-16). The page after the change is the answer.
import { idFromKey, type Send } from "../api/interaction-retries";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { keyOf, problem, problemOfWrite, readyReader, refused, unavailable } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";
import { decideWatchChange } from "./access";
import { writeWatchChange } from "./audit";
import { watchItemPage } from "./get-watch-item";
import { decideAgainAfterFirst, servedOnce } from "./idempotency";
import { decidedSightOfReadRow, readReceiptAcrossPorts, receiptTraceOf } from "./receipt-reader";
import type { PolicyWatchDoorCall, PolicyWatchDoorServices } from "./routes";
import { receiptRecordOf } from "./watch-input";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_FIELDS = ["kind", "title", "sourceItemId", "sensitivity"];

const refusedBecause = (reason: string, receiptConsultationTitle?: string): RegisterDoorOutcome =>
  ({ kind: "problem", problem: { kind: "refused", reason, ...(receiptConsultationTitle === undefined ? {} : { receiptConsultationTitle }) } });

/** Whether this receipt is already recorded on the item (the unique key of data-model section 1.5 is the item and the receipt). */
async function alreadyRecorded(reader: RegisterReader, itemId: string, receiptId: string) {
  const read = await reader.listAll("watch-receipt", { where: { watchItem: itemId, receiptId }, fields: ["receiptId"] });
  return read.ok ? { ok: true as const, row: read.value.rows[0] } : read;
}

export async function recordReceiptDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<RegisterDoorOutcome> {
  const itemId = (call.route.id ?? "").toLowerCase();
  if (!UUID.test(itemId)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  // The entry of a recorded receipt is the change itself, so the reads are not logged one by one (data-model section 7).
  reader.request.gathered = [];

  const decideNow = async (): Promise<RegisterDoorOutcome | undefined> => {
    const decided = await decideWatchChange(reader, "recordReceipt", itemId, [...ITEM_FIELDS]);
    return "refusal" in decided ? decided.refusal : undefined;
  };
  const decided = await decideWatchChange(reader, "recordReceipt", itemId, [...ITEM_FIELDS]);
  if ("refusal" in decided) return decided.refusal;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const input = receiptRecordOf(call.body);
  if (!input.ok) return refused(input.field);
  if (decided.row.kind !== "consultation") return refusedBecause("not_a_consultation");

  const send: Send = { claims: call.claims, operation: call.route.operation, id: itemId, key: idempotency.key };
  const receiptId = input.value.receiptId;
  const sourceItemId = String(decided.row.sourceItemId ?? "");
  return servedOnce(services, call, idempotency.key, decideAgainAfterFirst(decideNow), async () => {
    const earlier = await alreadyRecorded(reader, itemId, receiptId);
    if (!earlier.ok) return problemOfWrite(reader, earlier.failure);
    if (earlier.row !== undefined) return pageAfter(services, reader, itemId, new Set());

    const read = await readReceiptAcrossPorts(decidedSightOfReadRow(decided.row), receiptId, services.receiptPortal, undefined, receiptTraceOf(services, call.requestId));
    if (read.kind === "not_found") return refusedBecause("receipt_not_found");
    // A portal that cannot be read means nothing is stored: the user is told to try again, never that the receipt is wrong.
    if (read.kind !== "fresh") return problem("unavailable");
    if (read.receipt.consultationItemId !== sourceItemId) return refusedBecause("receipt_other_consultation", read.receipt.consultationTitle);

    const now = (services.now ?? (() => new Date()))();
    const fields = { watchItem: itemId, receiptId, lodgedAt: read.receipt.lodgedAt, status: read.receipt.status, lastCheckedAt: now.toISOString() };
    const made = await writeWatchChange(reader.request, "receiptRecorded", undefined, () => reader.request.store.createRecord("watch-receipt", fields, idFromKey(send, "receipt")));
    if (made.status === "failure") {
      // A rival recorded the same receipt between our read and our write (the store's unique key): it is kept once, so this is the same answer as a repeat.
      if (made.error.category !== "conflict") return problemOfWrite(reader, made);
      const rival = await alreadyRecorded(reader, itemId, receiptId);
      return rival.ok && rival.row !== undefined ? pageAfter(services, reader, itemId, new Set()) : problem("outcome_unknown");
    }
    return pageAfter(services, reader, itemId, new Set([made.value.id]));
  });
}

/** The page as it stands after the change; the receipt just read is shown as fresh and nothing else is read at the portal. */
async function pageAfter(services: PolicyWatchDoorServices, reader: RegisterReader, itemId: string, freshReceiptRowIds: ReadonlySet<string>): Promise<RegisterDoorOutcome> {
  const page = await watchItemPage(services, reader, itemId, { freshReceiptRowIds });
  return page.kind === "ok" ? page : problem("outcome_unknown");
}
