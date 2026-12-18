// F-045 T077, T078 (FR-010, FR-012, FR-014; data-model.md sections 1.5 and 4; contracts/policy-watch-bff.openapi.yaml `ReceiptView`): the receipts of a
// watch item as one viewer sees them.
//   - Stored receipts are read as the viewer through F-006, one request for all the items of a page (a receipt of an item the viewer cannot open is never read).
//   - A receipt is refreshed from the portal only for a viewer who is present (`DecidedSight`, receipt-reader.ts) and only when the door asks: the item page
//     reads every receipt (up to 20), the list reads within its cap of 10 calls, and a door that has just changed something reads none.
//   - Only the item page stores a refreshed status, and only for a viewer with the Q4 right, when the status differs or the stored time is at least 5 minutes
//     old (DEC-F045-22). The access-log entry is written before the store (F-006's change step). If the entry or the store fails, nothing is stored and the
//     page still answers 200 with the fresh status, `statusStored: false` and a plain-English `statusNote`.
//   - The receipt id is shown to a viewer with the Q4 right only (DEC-F045-08).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { writeWatchChange } from "./audit";
import { WATCH_MESSAGES } from "./messages";
import { readReceiptAcrossPorts, decidedSightOfReadRow, receiptTraceOf, type PortalCallCap, type ReceiptFailureKind } from "./receipt-reader";
import type { PolicyWatchDoorServices } from "./routes";

/** A row lists its first 10 receipts; the item page lists all of them, up to 20 (contract `WatchListRow.receipts`, `WatchItemView.receipts`). */
export const MOST_RECEIPTS_PER_ROW = 10;
export const MOST_RECEIPTS_PER_ITEM = 20;
/** A stored status is refreshed at least this often when the item is opened by a Q4 viewer, even if it has not changed (DEC-F045-22). */
const REFRESH_AFTER_MILLISECONDS = 5 * 60_000;

export type SubmissionStatus = "received" | "under_review" | "closed";

/** The contract's ReceiptView. */
export interface ReceiptView {
  receiptId?: string;
  lodgedAt: string;
  status: SubmissionStatus;
  lastCheckedAt: string;
  receiptCheck: "fresh" | "failed" | "not_checked";
  failureKind?: ReceiptFailureKind;
  statusStored?: boolean;
  statusNote?: string;
}

interface StoredReceipt { id: string; version: string; watchItem: string; receiptId: string; lodgedAt: string; status: SubmissionStatus; lastCheckedAt: string }

const STATUSES: readonly string[] = ["received", "under_review", "closed"];
const text = (value: unknown): string => (typeof value === "string" ? value : "");

function storedReceiptOf(row: StoredRecord): StoredReceipt | undefined {
  const { watchItem, receiptId, lodgedAt, status, lastCheckedAt } = row as Record<string, unknown>;
  // A row that is not a whole receipt is left out: nothing half-made is shown.
  if (![watchItem, receiptId, lodgedAt, status, lastCheckedAt].every((value) => typeof value === "string" && value.length > 0) || !STATUSES.includes(status as string)) return undefined;
  return { id: row.id, version: String(row.version), watchItem: text(watchItem), receiptId: text(receiptId), lodgedAt: text(lodgedAt), status: status as SubmissionStatus, lastCheckedAt: text(lastCheckedAt) };
}

/** The stored receipts of these items, oldest lodged first, grouped by item. One request per 100 items, none when there are none. */
export async function readStoredReceipts(reader: RegisterReader, itemIds: readonly string[]): Promise<ReadResult<Map<string, StoredReceipt[]>>> {
  const grouped = new Map<string, StoredReceipt[]>();
  if (itemIds.length === 0) return { ok: true, value: grouped };
  const read = await reader.listIn("watch-receipt", "watchItem", itemIds, { fields: ["watchItem", "receiptId", "lodgedAt", "status", "lastCheckedAt"] });
  if (!read.ok) return read;
  for (const row of read.value) {
    const receipt = storedReceiptOf(row);
    if (receipt === undefined) continue;
    grouped.set(receipt.watchItem, [...(grouped.get(receipt.watchItem) ?? []), receipt]);
  }
  for (const receipts of grouped.values()) receipts.sort((a, b) => Date.parse(a.lodgedAt) - Date.parse(b.lodgedAt) || a.id.localeCompare(b.id));
  return { ok: true, value: grouped };
}

/** How the receipts of one door are shown. */
export type ReceiptMode =
  /** The item page: read every receipt now, and store a changed or old status for a Q4 viewer. */
  | { kind: "item"; storeStatus: boolean }
  /** The list: read within the cap, never store. */
  | { kind: "list"; cap: PortalCallCap }
  /** A door that has just changed something: no portal call, the stored status is shown; the receipts named here were read a moment ago. */
  | { kind: "stored"; freshReceiptRowIds?: ReadonlySet<string> };

export interface ReceiptsOfItem {
  services: PolicyWatchDoorServices;
  reader: RegisterReader;
  item: StoredRecord;
  stored: readonly StoredReceipt[];
  /** Whether the viewer holds the Q4 right: they see the receipt id. */
  showReceiptId: boolean;
  mode: ReceiptMode;
}

function storedView(receipt: StoredReceipt, showReceiptId: boolean, receiptCheck: ReceiptView["receiptCheck"], extra: Partial<ReceiptView> = {}): ReceiptView {
  return { ...(showReceiptId ? { receiptId: receipt.receiptId } : {}), lodgedAt: receipt.lodgedAt, status: receipt.status, lastCheckedAt: receipt.lastCheckedAt, receiptCheck, ...extra };
}

/** Whether a fresh status should be stored: it differs from the stored one, or the stored time is at least 5 minutes old. */
function worthStoring(receipt: StoredReceipt, freshStatus: SubmissionStatus, now: Date): boolean {
  return freshStatus !== receipt.status || now.getTime() - Date.parse(receipt.lastCheckedAt) >= REFRESH_AFTER_MILLISECONDS;
}

/** Stores a fresh status for the viewer who opened the item; false when the entry or the store failed, and then nothing was stored. */
async function storeFreshStatus(reader: RegisterReader, receipt: StoredReceipt, status: SubmissionStatus, now: Date): Promise<boolean> {
  const user = await reader.user();
  const written = await writeWatchChange(reader.request, "receiptStatusStored", receipt.id, () =>
    reader.request.store.updateRecord("watch-receipt", receipt.id, receipt.version, { status, lastCheckedAt: now.toISOString(), statusStoredBy: user.hubUserId }));
  return written.status === "success";
}

/** The receipts of one item as the viewer sees them, in lodged order, at most as many as the door lists. */
export async function receiptViewsOf(input: ReceiptsOfItem): Promise<ReceiptView[]> {
  const { services, reader, item, mode, showReceiptId } = input;
  const most = mode.kind === "list" ? MOST_RECEIPTS_PER_ROW : MOST_RECEIPTS_PER_ITEM;
  const receipts = input.stored.slice(0, most);
  if (mode.kind === "stored") return receipts.map((receipt) => storedView(receipt, showReceiptId, mode.freshReceiptRowIds?.has(receipt.id) ? "fresh" : "not_checked"));

  const now = (services.now ?? (() => new Date()))();
  const sight = decidedSightOfReadRow(item);
  const views: ReceiptView[] = [];
  // One at a time and in row order, so the list's cap is spent on the first rows' receipts (contract `listWatchItems`).
  for (const receipt of receipts) {
    const read = await readReceiptAcrossPorts(sight, receipt.receiptId, services.receiptPortal, mode.kind === "list" ? mode.cap : undefined, receiptTraceOf(services, reader.request.caller.requestId));
    if (read.kind === "not_checked") { views.push(storedView(receipt, showReceiptId, "not_checked")); continue; }
    // A failed read, or a receipt the portal no longer knows, keeps what was stored; the viewer is told in words, never by an error page (FR-012).
    if (read.kind !== "fresh") { views.push(storedView(receipt, showReceiptId, "failed", { failureKind: read.kind === "failed" ? read.failureKind : "unavailable" })); continue; }

    const fresh = { ...storedView(receipt, showReceiptId, "fresh"), lodgedAt: read.receipt.lodgedAt, status: read.receipt.status, lastCheckedAt: now.toISOString() };
    if (mode.kind === "list" || !mode.storeStatus) { views.push({ ...fresh, statusStored: false }); continue; }
    if (!worthStoring(receipt, read.receipt.status, now)) { views.push({ ...fresh, statusStored: false }); continue; }
    const savedNow = await storeFreshStatus(reader, receipt, read.receipt.status, now);
    views.push(savedNow ? { ...fresh, statusStored: true } : { ...fresh, statusStored: false, statusNote: WATCH_MESSAGES.statusNotSaved });
  }
  return views;
}
