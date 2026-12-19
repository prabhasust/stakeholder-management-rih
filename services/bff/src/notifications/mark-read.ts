// Marking notifications read (F-032 FR-014, Story 6 scenario 2, T077). Only `readOn` changes, and only on the caller's own rows (RS-48);
// a row that is already read keeps its first time, so a repeat changes nothing. Each change is written to the access log before the store
// is asked, and each row's record is read as the caller first: a row whose record the caller may not open now is not marked.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { withChangeLogged } from "../access/access-logging-steps";
import { listRecords } from "../access/access-reads";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { unreadRowsOf } from "./count";
import { NOTIFICATION_ROW_FIELDS, openableRecords, recordKeyOf, type Read } from "./list";

export type MarkOne = { found: false } | { found: true };

async function markRow(reader: RegisterReader, row: StoredRecord, now: Date): Promise<Read<null>> {
  const written = await withChangeLogged(reader.request, {
    operation: "markNotificationRead", action: "edit", storeTable: storeTableOf("notification"), id: row.id,
    call: () => reader.request.store.updateRecord("notification", row.id, row.version, { readOn: now.toISOString() }),
  });
  return written.status === "failure" ? { ok: false, failure: written } : { ok: true, value: null };
}

/**
 * One notification. A row that is missing, is another user's, or whose record the caller may not open now gives `found: false`, the
 * same for all three (FS-ACC-04).
 */
export async function markOneRead(reader: RegisterReader, id: string, now: Date): Promise<Read<MarkOne>> {
  const listed = await listRecords(reader.request, "notification", {
    where: { id: id.toLowerCase(), recipient: reader.request.caller.objectId }, fields: NOTIFICATION_ROW_FIELDS, pageSize: 1,
  });
  if (listed.status === "failure") return { ok: false, failure: listed };
  const [row] = listed.value.records;
  if (row === undefined) return { ok: true, value: { found: false } };
  const records = await openableRecords(reader, [row]);
  if (!records.ok) return records;
  if (!records.value.has(recordKeyOf(row))) return { ok: true, value: { found: false } };
  if (row.readOn !== null && row.readOn !== undefined) return { ok: true, value: { found: true } };
  const marked = await markRow(reader, row, now);
  return marked.ok ? { ok: true, value: { found: true } } : marked;
}

/** Every unread row the caller may open now, up to the read limit, newest first. Rows the caller may not open are left as they are. */
export async function markAllRead(reader: RegisterReader, now: Date): Promise<Read<{ marked: number; moreUnread: boolean }>> {
  const unread = await unreadRowsOf(reader, now);
  if (!unread.ok) return unread;
  let marked = 0;
  for (const row of unread.value.rows) {
    const done = await markRow(reader, row, now);
    if (!done.ok) return done;
    marked += 1;
  }
  return { ok: true, value: { marked, moreUnread: unread.value.moreRows } };
}
