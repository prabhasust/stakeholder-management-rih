// F-035 T040 (FR-001, FR-003, FR-004; data-model.md section 4): the feed's five sources, read as the signed-in user. Each is read
// newest first with a keyset (`after`), a page of 100 at a time, and stops as soon as a page reaches an item older than the
// window, so a long history is never read past what the feed shows. A source whose read hit the page limit says so
// (`complete: false`) and the door passes that on. Nothing here decides who may see a record: the record set was read as the
// user (record-set.ts) and `item-access.ts` reads every record an entry names, as the user, before it is shown.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import { addDaysTo } from "../../../../packages/commitment-rules/canberra-date";
import { dueState } from "../../../../packages/commitment-rules/due-state";
import { dueFactsOf } from "../commitments/commitment-page";
import type { RegisterReader, RowsRead } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { overdueItemId } from "./activity-ids";
import type { FeedKey } from "./feed-merge";
import { canberraMidnightOf, isInWindow } from "./feed-window";
import type { RecordRef, SetTable } from "./record-set";

export type ItemKind = "change" | "commitment-change" | "overdue" | "mention";
/** Why an item is in the feed (data-model.md section 3 `reasons`). */
export type FeedReason = "followed" | "owned" | "mentioned" | "sent";

/** One item before its access is checked and its words are worked out. */
export interface FeedEntry extends FeedKey {
  itemKind: ItemKind;
  record: RecordRef;
  /** The row it came from: an activity entry, a history row, a commitment (overdue) or a mention row. */
  row: StoredRecord;
  reasons: FeedReason[];
  /** The change kind of a history row or an overdue item, which the stored row does not carry. */
  change?: string;
  /** A mention the caller sent: every colleague that send reached, one row each. */
  sentRows?: StoredRecord[];
}

/** The most pages one source is read for; beyond it the source is incomplete. */
const MAX_WINDOW_PAGES = 10;
const PAGE_SIZE = 100;
/** A `whereIn` on a field other than the id takes this many values (the same batch size as the register's reads). */
const VALUES_PER_BATCH = 30;
const COMMON_FIELDS = ["createdOn"];

const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

/** The ids in groups a `whereIn` takes. */
function batchesOf(ids: readonly string[]): string[][] {
  const unique = [...new Set(ids)];
  const batches: string[][] = [];
  for (let start = 0; start < unique.length; start += VALUES_PER_BATCH) batches.push(unique.slice(start, start + VALUES_PER_BATCH));
  return batches;
}

/**
 * Rows of one query, newest first by `sortField`, read page by page until a page reaches a row older than the window. The
 * rows returned may include some older than the window; the caller filters them.
 */
export async function windowedRows(
  reader: RegisterReader, table: "activity" | "commitment-history" | "mention", query: ListQuery, sortField: string, windowStart: Date,
): Promise<ReadResult<RowsRead>> {
  const rows: StoredRecord[] = [];
  let after: ListQuery["after"];
  for (let page = 0; page < MAX_WINDOW_PAGES; page += 1) {
    const read = await reader.listAll(table, { ...query, orderBy: { field: sortField, direction: "desc" }, pageSize: PAGE_SIZE, after }, 1);
    if (!read.ok) return read;
    rows.push(...read.value.rows);
    const last = read.value.rows[read.value.rows.length - 1];
    if (read.value.complete || last === undefined || !isInWindow(textOf(last[sortField]), windowStart)) return { ok: true, value: { rows, complete: true } };
    after = { values: [textOf(last[sortField])], id: last.id };
  }
  return { ok: true, value: { rows, complete: false } };
}

/** Rows of one table for many values of one field, each batch read as a window. */
async function windowedRowsIn(
  reader: RegisterReader, table: "activity" | "commitment-history", field: string, ids: readonly string[], fields: string[], sortField: string, windowStart: Date,
): Promise<ReadResult<RowsRead>> {
  const rows: StoredRecord[] = [];
  let complete = true;
  for (const batch of batchesOf(ids)) {
    const read = await windowedRows(reader, table, { whereIn: { field, values: batch }, fields, includeArchived: true }, sortField, windowStart);
    if (!read.ok) return read;
    rows.push(...read.value.rows.filter((row) => isInWindow(textOf(row[sortField]), windowStart)));
    complete &&= read.value.complete;
  }
  return { ok: true, value: { rows, complete } };
}

export const ACTIVITY_FIELDS = ["recordTable", "record", "change", "occurredOn", "actor", "actorName", "fieldNames", "newValue", "person", "ownerRole", "relatedTable", "related", ...COMMON_FIELDS];
export const HISTORY_FIELDS = ["commitment", "field", "fromValue", "toValue", "actedBy", "actedOn", ...COMMON_FIELDS];
export const MENTION_FIELDS = ["mentionKey", "author", "authorName", "recipient", "recordTable", "record", "sentOn", ...COMMON_FIELDS];

/** The entry an activity row makes. One place, so the feed and the "Noted" door name an item the same way. */
export function activityEntryOf(row: StoredRecord, reasonsOf: (ref: RecordRef) => FeedReason[]): FeedEntry {
  const record = { table: textOf(row.recordTable) as SetTable, id: textOf(row.record) };
  return { itemKind: "change", id: row.id, occurredOn: textOf(row.occurredOn), savedOn: textOf(row.createdOn), record, row, reasons: reasonsOf(record), change: textOf(row.change) };
}

/** The entries of source 1: the activity entries of these records. */
export async function activityEntries(reader: RegisterReader, records: readonly RecordRef[], windowStart: Date, reasonsOf: (ref: RecordRef) => FeedReason[]): Promise<ReadResult<{ entries: FeedEntry[]; complete: boolean }>> {
  const read = await windowedRowsIn(reader, "activity", "record", records.map((ref) => ref.id), ACTIVITY_FIELDS, "occurredOn", windowStart);
  if (!read.ok) return read;
  return { ok: true, value: { entries: read.value.rows.map((row) => activityEntryOf(row, reasonsOf)), complete: read.value.complete } };
}

/** The kind of change a commitment-history row is: a status row with nothing before it is the commitment's creation. */
export function historyChangeOf(row: StoredRecord): string {
  if (row.field === "due-date") return "due-date-changed";
  if (row.field === "owner") return "owner-changed";
  return row.fromValue === null || row.fromValue === undefined ? "created" : "status-changed";
}

/** The entry a commitment-history row makes. */
export const historyEntryOf = (row: StoredRecord): FeedEntry => ({
  itemKind: "commitment-change", id: row.id, occurredOn: textOf(row.actedOn), savedOn: textOf(row.createdOn),
  record: { table: "commitment", id: textOf(row.commitment) }, row, reasons: ["owned"], change: historyChangeOf(row),
});

/** The entries of source 2: the history of the commitments the caller owns. */
export async function historyEntries(reader: RegisterReader, commitments: readonly RecordRef[], windowStart: Date): Promise<ReadResult<{ entries: FeedEntry[]; complete: boolean }>> {
  const read = await windowedRowsIn(reader, "commitment-history", "commitment", commitments.map((ref) => ref.id), HISTORY_FIELDS, "actedOn", windowStart);
  if (!read.ok) return read;
  return { ok: true, value: { entries: read.value.rows.map(historyEntryOf), complete: read.value.complete } };
}

/**
 * The entries of source 3: a commitment is overdue from 00:00 Canberra on the day after its due date while it is open or in
 * progress. Worked out here, never stored, from the commitments the caller owns (their rows are read by `item-access.ts`).
 */
export function overdueEntries(commitments: readonly StoredRecord[], today: string, windowStart: Date): FeedEntry[] {
  return commitments.flatMap((row): FeedEntry[] => {
    // F-021's own rule decides overdue, so the feed and the commitment screens never disagree.
    if (dueState(dueFactsOf(row), today) !== "overdue") return [];
    const dueDate = textOf(row.dueDate);
    const startedOn = canberraMidnightOf(addDaysTo(dueDate, 1)).toISOString();
    if (!isInWindow(startedOn, windowStart)) return [];
    return [{ itemKind: "overdue", id: overdueItemId({ commitment: row.id, dueDate }), occurredOn: startedOn, savedOn: startedOn, record: { table: "commitment", id: row.id }, row, reasons: ["owned"], change: "overdue" }];
  });
}

/** Sources 4 and 5: the mentions sent to the caller, and the caller's own sends (one item per send). */
export async function mentionEntries(reader: RegisterReader, me: string, windowStart: Date, which: { toMe: boolean; fromMe: boolean }): Promise<ReadResult<{ entries: FeedEntry[]; complete: boolean }>> {
  const entries: FeedEntry[] = [];
  let complete = true;
  if (which.toMe) {
    const read = await windowedRows(reader, "mention", { where: { recipient: me }, fields: MENTION_FIELDS }, "sentOn", windowStart);
    if (!read.ok) return read;
    complete &&= read.value.complete;
    for (const row of read.value.rows.filter((candidate) => candidate.recipient === me && isInWindow(textOf(candidate.sentOn), windowStart))) {
      entries.push({ itemKind: "mention", id: row.id, occurredOn: textOf(row.sentOn), savedOn: textOf(row.createdOn), record: { table: textOf(row.recordTable) as SetTable, id: textOf(row.record) }, row, reasons: ["mentioned"] });
    }
  }
  if (which.fromMe) {
    const read = await windowedRows(reader, "mention", { where: { author: me }, fields: MENTION_FIELDS }, "sentOn", windowStart);
    if (!read.ok) return read;
    complete &&= read.value.complete;
    const sends = new Map<string, StoredRecord[]>();
    for (const row of read.value.rows.filter((candidate) => candidate.author === me && isInWindow(textOf(candidate.sentOn), windowStart))) {
      sends.set(textOf(row.mentionKey), [...(sends.get(textOf(row.mentionKey)) ?? []), row]);
    }
    for (const [mentionKey, rows] of sends) {
      const first = rows[0];
      entries.push({ itemKind: "mention", id: mentionKey, occurredOn: textOf(first.sentOn), savedOn: textOf(first.createdOn), record: { table: textOf(first.recordTable) as SetTable, id: textOf(first.record) }, row: first, reasons: ["sent"], sentRows: rows });
    }
  }
  return { ok: true, value: { entries, complete } };
}
