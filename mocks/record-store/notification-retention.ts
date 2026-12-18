// RS-45 retention (F-032 OI-F032-RETENTION, FR-014; T020): a user's list leaves out a notification older than the setting
// `notification.listRetentionDays` (30 days by default), but the row stays in the store. In its own small file so
// `operation-context.ts` can use it without importing the writers' rules, which import `operation-context.ts`.
import { LIST_RETENTION_DAYS_KEY, readListRetentionDays } from "../../packages/access-model/setting-validators";
import type { RecordStore, StoredRow } from "./store";

export const NOTIFICATIONS = "srih_notifications";
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** The text of one setting row, or nothing when the store holds no row for the key. */
export function settingText(store: RecordStore, key: string): string | undefined {
  const row = store.rowsOf("srih_settings").find((candidate) => candidate.columns.srih_key === key);
  return row === undefined ? undefined : String(row.columns.srih_value ?? "");
}

/** Whether a notification is older than the retention setting. A row of any other table never is. */
export function isPastRetention(store: RecordStore, row: StoredRow, nowMilliseconds: number = Date.now()): boolean {
  if (row.entitySet !== NOTIFICATIONS) return false;
  const days = readListRetentionDays(settingText(store, LIST_RETENTION_DAYS_KEY));
  const raisedOn = Date.parse(String(row.columns.srih_raisedon ?? ""));
  return Number.isFinite(raisedOn) && nowMilliseconds - raisedOn > days * MILLISECONDS_PER_DAY;
}
