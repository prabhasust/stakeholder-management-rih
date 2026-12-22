// The unread count and the rows "mark all read" works on (F-032 FR-014, FR-010, T077). At most `notifications.countReadLimit` rows
// (200 unless the setting says less) are read, newest first, so the count is never a scan of the whole table. A row whose record the
// caller may not open now, or that is past retention, is not counted. When more rows exist than the limit, `atLeast` is true and the
// header shows the number with a plus sign.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { COUNT_READ_LIMIT_KEY, readCountReadLimit } from "../../../../packages/access-model/setting-validators";
import type { RegisterReader } from "../register/register-reads";
import { openableRecords, ownNotificationRows, recordKeyOf, retentionCutoff, type Read } from "./list";

const STORE_PAGE = 100;

export interface UnreadRows {
  /** The unread rows the caller may open now, newest first, out of the first `limit` rows. */
  rows: StoredRecord[];
  /** True when the store has rows beyond the limit that were not read. */
  moreRows: boolean;
}

export async function unreadRowsOf(reader: RegisterReader, now: Date): Promise<Read<UnreadRows>> {
  const limit = readCountReadLimit(await reader.settingText(COUNT_READ_LIMIT_KEY));
  const cutoff = await retentionCutoff(reader, now);
  const inWindow: StoredRecord[] = [];
  let cursor: string | undefined;
  let moreRows = false;
  while (inWindow.length < limit) {
    const page = await ownNotificationRows(reader, Math.min(STORE_PAGE, limit - inWindow.length), cursor);
    if (!page.ok) return page;
    const fresh = page.value.rows.filter((row) => String(row.raisedOn) >= cutoff);
    inWindow.push(...fresh);
    cursor = page.value.nextCursor;
    if (fresh.length < page.value.rows.length || cursor === undefined) { cursor = undefined; break; }
  }
  moreRows = cursor !== undefined;
  const records = await openableRecords(reader, inWindow);
  if (!records.ok) return records;
  const rows = inWindow.filter((row) => (row.readOn === null || row.readOn === undefined) && records.value.has(recordKeyOf(row)));
  return { ok: true, value: { rows, moreRows } };
}

export async function countUnread(reader: RegisterReader, now: Date): Promise<Read<{ unread: number; atLeast: boolean }>> {
  const read = await unreadRowsOf(reader, now);
  return read.ok ? { ok: true, value: { unread: read.value.rows.length, atLeast: read.value.moreRows } } : read;
}
