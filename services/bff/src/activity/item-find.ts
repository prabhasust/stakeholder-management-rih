// F-035 T064 (FR-019, FR-020, FR-008; data-model.md sections 1.4 and 3): finds one feed item by its kind and id, as the caller
// holds it, for the "Noted" doors. An item is found only if it is inside the 30-day window and the caller may open every record
// it names, so a missing item, one outside the window and a hidden one are all `undefined`, and the door answers all three
// with the one 404. Everything is read as the signed-in user; nothing here decides access by itself.
// The item's author is set from the item, never from the request: an activity entry's actor, a history row's actor, a mention's
// author. A system entry (no actor) and an overdue item have none, so only their noter ever sees a mark on them (FR-020).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import type { Sensitivity } from "../../../../packages/access-model";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { activityEntryOf, ACTIVITY_FIELDS, HISTORY_FIELDS, historyEntryOf, MENTION_FIELDS, overdueEntries, windowedRows, type FeedEntry } from "./feed-sources";
import { isInWindow, windowStartOf } from "./feed-window";
import { levelOfEntry, readItemRecords, recordKey } from "./item-access";
import { recordSetOf } from "./record-set";

/** The kinds of item a user can mark, as the contract's `ItemKind` path parameter spells them. */
export const ITEM_KINDS = ["change", "commitment-change", "overdue", "mention"] as const;
export type MarkableKind = typeof ITEM_KINDS[number];
export const isItemKind = (value: string): value is MarkableKind => (ITEM_KINDS as readonly string[]).includes(value);

export interface FoundItem {
  entry: FeedEntry;
  /** The hub user who made the change or sent the mention; null for a system entry and an overdue item. */
  author: string | null;
  /** The scope of the item's record and the higher of its level and its related record's: what a mark on it takes (data-model 1.4). */
  scope: string;
  sensitivity: Sensitivity;
}

const textOrNull = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

/** An overdue item is worked out from the commitments the caller owns, so it is found among them. */
async function overdueEntryOf(reader: RegisterReader, id: string, now: Date): Promise<ReadResult<FeedEntry | undefined>> {
  const set = await recordSetOf(reader, now);
  if (!set.ok) return set;
  const ids = set.value.owned.filter((ref) => ref.table === "commitment").map((ref) => ref.id);
  const rows: StoredRecord[] = [];
  for (let start = 0; start < ids.length; start += 100) {
    const read = await reader.listIn("commitment", "id", ids.slice(start, start + 100), { fields: ["dueDate", "status", "removal", "title"], includeArchived: true });
    if (!read.ok) return read;
    rows.push(...read.value.filter((row) => row.removal !== "soft-deleted" && row.state !== "archived"));
  }
  return { ok: true, value: overdueEntries(rows, canberraDateOf(now), windowStartOf(now)).find((entry) => entry.id === id) };
}

/**
 * A mention as the caller holds it: a colleague's item is their own notice (the mention row's id); the author's item is the
 * send, named by its `mentionKey`. A row id the caller can read only as the author is not an item of theirs.
 */
async function mentionEntryOf(reader: RegisterReader, me: string, id: string, now: Date): Promise<ReadResult<FeedEntry | undefined>> {
  const row = await reader.readOne("mention", id, MENTION_FIELDS);
  if (!row.ok) return row;
  if (row.value !== undefined) {
    if (row.value.recipient !== me) return { ok: true, value: undefined };
    return { ok: true, value: mentionEntry(row.value, ["mentioned"]) };
  }
  const sends = await windowedRows(reader, "mention", { where: { author: me }, fields: MENTION_FIELDS }, "sentOn", windowStartOf(now));
  if (!sends.ok) return sends;
  const rows = sends.value.rows.filter((candidate) => candidate.author === me && candidate.mentionKey === id);
  return { ok: true, value: rows.length === 0 ? undefined : { ...mentionEntry(rows[0], ["sent"]), id, sentRows: rows } };
}

const mentionEntry = (row: StoredRecord, reasons: FeedEntry["reasons"]): FeedEntry => ({
  itemKind: "mention", id: row.id, occurredOn: String(row.sentOn ?? ""), savedOn: String(row.createdOn ?? ""),
  record: { table: row.recordTable as "person", id: String(row.record ?? "") }, row, reasons,
});

async function entryOf(reader: RegisterReader, me: string, kind: MarkableKind, id: string, now: Date): Promise<ReadResult<FeedEntry | undefined>> {
  if (kind === "change") {
    const row = await reader.readOne("activity", id, ACTIVITY_FIELDS);
    return row.ok ? { ok: true, value: row.value && activityEntryOf(row.value, () => []) } : row;
  }
  if (kind === "commitment-change") {
    const row = await reader.readOne("commitment-history", id, HISTORY_FIELDS);
    return row.ok ? { ok: true, value: row.value && historyEntryOf(row.value) } : row;
  }
  return kind === "mention" ? mentionEntryOf(reader, me, id, now) : overdueEntryOf(reader, id, now);
}

/** The item, or `undefined` when it is missing, outside the window, or names a record the caller may not open. */
export async function findItem(reader: RegisterReader, me: string, kind: MarkableKind, id: string, now: Date): Promise<ReadResult<FoundItem | undefined>> {
  const found = await entryOf(reader, me, kind, id, now);
  if (!found.ok) return found;
  const entry = found.value;
  if (entry === undefined || !isInWindow(entry.occurredOn, windowStartOf(now))) return { ok: true, value: undefined };
  const records = await readItemRecords(reader, [entry]);
  if (!records.ok) return records;
  const sensitivity = levelOfEntry(entry, records.value);
  const record = records.value.get(recordKey(entry.record.table, entry.record.id));
  if (sensitivity === undefined || record === undefined) return { ok: true, value: undefined };
  const { row } = entry;
  const author = kind === "change" ? textOrNull(row.actor) : kind === "commitment-change" ? textOrNull(row.actedBy) : kind === "mention" ? textOrNull(row.author) : null;
  return { ok: true, value: { entry, author, scope: String(record.scope), sensitivity } };
}
