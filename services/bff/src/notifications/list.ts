// The caller's notification list (F-032 FR-014, FR-010, FR-011, FR-047, T077). Three steps, all as the caller:
//   1. the caller's own rows, newest first (the store's party-only rule, RS-48, gives no one else's);
//   2. each row's record, read as the caller through F-006's reads, so a record the caller may not open now is not found;
//   3. the words, worked out from that record at this moment (never stored, D12).
// A row whose record the caller may not open is dropped without trace: no item, no placeholder, no gap in the count. Rows past the
// retention setting are hidden, not deleted (DEC-F032-11). The page is at most 100 items.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { LIST_RETENTION_DAYS_KEY, readListRetentionDays, readWording } from "../../../../packages/access-model/setting-validators";
import type { NotificationKind } from "../../../../packages/notification-rules/kinds";
import { wordingSettingKey } from "../../../../packages/notification-rules/wording";
import { listRecords } from "../access/access-reads";
import type { RegisterReader } from "../register/register-reads";
import { recordPathOf, whatHappenedOf } from "./item-words";
import type { NotificationRecordTable } from "./raise";

export const NOTIFICATION_ROW_FIELDS = ["kind", "recordTable", "record", "raisedOn", "readOn"];
/** At most this many store pages are read to fill one page, so a long run of hidden rows cannot keep one request busy. */
const MOST_STORE_PAGES = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

export type Read<Value> = { ok: true; value: Value } | { ok: false; failure: ConnectorFailureResult };

/** The contract's `NotificationItem`. */
export interface NotificationItem {
  notificationId: string;
  kind: NotificationKind;
  whatHappened: string;
  recordKind: NotificationRecordTable;
  recordPath: string;
  dateThatMatters: string | null;
  title: string | null;
  sensitivity: string;
  raisedOn: string;
  read: boolean;
}

const RECORD_FIELDS: Record<NotificationRecordTable, string[]> = { commitment: ["title", "dueDate"], position: [], risk: [], person: [], organisation: [] };

/** The oldest `raisedOn` the list shows: the retention setting counted back from now. An unreadable setting gives one day (fails closed). */
export async function retentionCutoff(reader: RegisterReader, now: Date): Promise<string> {
  const days = readListRetentionDays(await reader.settingText(LIST_RETENTION_DAYS_KEY));
  return new Date(now.getTime() - days * DAY_MS).toISOString();
}

/** One page of the caller's own rows, newest first. `recipient` is written last, so no caller of this file can ask for another user's. */
export async function ownNotificationRows(
  reader: RegisterReader, pageSize: number, cursor?: string,
): Promise<Read<{ rows: StoredRecord[]; nextCursor?: string }>> {
  const listed = await listRecords(reader.request, "notification", {
    where: { recipient: reader.request.caller.objectId }, orderBy: { field: "raisedOn", direction: "desc" },
    fields: NOTIFICATION_ROW_FIELDS, pageSize, cursor,
  });
  return listed.status === "failure" ? { ok: false, failure: listed } : { ok: true, value: { rows: listed.value.records, nextCursor: listed.value.nextCursor } };
}

/** The records of these rows that the caller may open now, by table and id. A record the caller may not open is simply not in the map. */
export async function openableRecords(reader: RegisterReader, rows: readonly StoredRecord[]): Promise<Read<Map<string, StoredRecord>>> {
  const found = new Map<string, StoredRecord>();
  for (const table of Object.keys(RECORD_FIELDS) as NotificationRecordTable[]) {
    const ids = rows.filter((row) => row.recordTable === table).map((row) => String(row.record).toLowerCase());
    if (ids.length === 0) continue;
    const read = await reader.listIn(table, "id", ids, { fields: RECORD_FIELDS[table] });
    if (!read.ok) return read;
    for (const record of read.value) found.set(`${table}:${record.id.toLowerCase()}`, record);
  }
  return { ok: true, value: found };
}

export const recordKeyOf = (row: StoredRecord): string => `${String(row.recordTable)}:${String(row.record).toLowerCase()}`;

/** The item of one row, from its record as the caller may see it now. A commitment gives its title and due day only at sensitivity general. */
async function itemOf(reader: RegisterReader, row: StoredRecord, record: StoredRecord): Promise<NotificationItem> {
  const kind = row.kind as NotificationKind;
  const table = row.recordTable as NotificationRecordTable;
  const open = table === "commitment" && record.sensitivity === "general";
  const dateThatMatters = open && typeof record.dueDate === "string" ? record.dueDate.slice(0, 10) : null;
  const title = open && kind === "commitment-reminder" && typeof record.title === "string" ? record.title.slice(0, 200) : null;
  const wording = readWording(await reader.settingText(wordingSettingKey(kind)));
  return {
    notificationId: row.id, kind, whatHappened: whatHappenedOf({ kind, recordTable: table, wording, dueDate: dateThatMatters, title }),
    recordKind: table, recordPath: recordPathOf(table, String(row.record)), dateThatMatters, title,
    sensitivity: String(record.sensitivity), raisedOn: String(row.raisedOn), read: row.readOn !== null && row.readOn !== undefined,
  };
}

export interface NotificationPage {
  items: NotificationItem[];
  nextCursor?: string;
}

/**
 * One page. A store page whose rows are all hidden is followed by the next one (up to five), so a page is empty only when no more
 * rows are left to show. The cursor given back is the store's, signed by the door.
 */
export async function readNotificationPage(reader: RegisterReader, now: Date, pageSize: number, cursor?: string): Promise<Read<NotificationPage>> {
  const cutoff = await retentionCutoff(reader, now);
  let next = cursor;
  for (let pagesRead = 0; pagesRead < MOST_STORE_PAGES; pagesRead += 1) {
    const page = await ownNotificationRows(reader, pageSize, next);
    if (!page.ok) return page;
    const inWindow = page.value.rows.filter((row) => String(row.raisedOn) >= cutoff);
    // Newest first: once a row is past retention every later one is too, so there is nothing more to follow.
    const reachedRetention = inWindow.length < page.value.rows.length;
    const records = await openableRecords(reader, inWindow);
    if (!records.ok) return records;
    const items: NotificationItem[] = [];
    for (const row of inWindow) {
      const record = records.value.get(recordKeyOf(row));
      if (record !== undefined) items.push(await itemOf(reader, row, record));
    }
    next = reachedRetention ? undefined : page.value.nextCursor;
    if (items.length > 0 || next === undefined) return { ok: true, value: { items, ...(next === undefined ? {} : { nextCursor: next }) } };
  }
  return { ok: true, value: { items: [], nextCursor: next } };
}
