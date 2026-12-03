// Gap detection for the period query (F-006 T087; research R-05, D5, FR-017, FR-018; data-model section 8 outcome
// `gap`). The durable backstop behind the in-memory queue: the BFF reads the change history of each access setting
// row as the reviewer (F-005 readChangeHistory, metadata only) and lists every change in the period that has no
// matching log entry as an entry with outcome `gap`. So a settings change whose entry was never written (a repair
// while the log was down and the process restarted before the late write) is always shown.
//
// ASSUMPTION (the contract and R-05 do not say how a change "matches" an entry): per setting row, the changes are
// paired in time order with the allowed `settings-change` and `repair` entries that name that row, at any time (a
// late write comes after the change). A save that failed wrote an `allowed` and then a `failed` entry with one request
// id and changed nothing, so its entries are not counted. The changes left over, the latest ones, are the gaps. The
// change history names a store user id, not the token's object id, so the user is not used to match.
import { createHash } from "node:crypto";
import type { AccessLogEntryRow } from "../../../../packages/canonical-model/types";
import type { AccessLogEntryView, AccessLogReviewer } from "./access-log-query";
import { readAccessSettingRows } from "./access-settings-reader";

const SETTING_TABLE = "srih_setting";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The entry actions that record a saved settings change (data-model section 8, AM-16). */
const SETTINGS_ACTIONS: ReadonlyArray<AccessLogEntryRow["action"]> = ["settings-change", "repair"];
/** A gap has no request of its own: nothing was logged for it. ASSUMPTION: the contract needs a value, so a fixed one. */
const NO_REQUEST = "unknown";

/** The gaps of the period in time order, or undefined when the store could not answer (the caller fails closed). */
export async function readSettingsGaps(reviewer: AccessLogReviewer, from: string, to: string): Promise<AccessLogEntryView[] | undefined> {
  const rows = await readAccessSettingRows(reviewer.settingsStore);
  if (rows === undefined) return undefined;
  const gaps: AccessLogEntryView[] = [];
  // The seeded table may hold a row twice; each row's history is read once.
  for (const row of uniqueById(rows)) {
    const rowGaps = await gapsOfRow(reviewer, row, from, to);
    if (rowGaps === undefined) return undefined;
    gaps.push(...rowGaps);
  }
  return gaps.sort((first, second) => Date.parse(first.time) - Date.parse(second.time));
}

async function gapsOfRow(
  reviewer: AccessLogReviewer, row: { id: string; key: string }, from: string, to: string,
): Promise<AccessLogEntryView[] | undefined> {
  const history = await reviewer.settingsStore.readChangeHistory("setting", row.id);
  if (history.status === "failure") return undefined;
  const changes = history.value
    .filter((change) => change.action === "change" && Date.parse(change.at) < Date.parse(to))
    .sort((first, second) => Date.parse(first.at) - Date.parse(second.at));
  const entries = await entriesNamingRow(reviewer, row.id);
  if (entries === undefined) return undefined;
  const unmatched = changes.slice(countOfSavedChanges(entries));
  return unmatched
    .filter((change) => Date.parse(change.at) >= Date.parse(from))
    .map((change) => gapOf(row, change.at, change.by));
}

/** Every entry naming the setting row, all pages. */
async function entriesNamingRow(reviewer: AccessLogReviewer, rowId: string): Promise<AccessLogEntryRow[] | undefined> {
  const entries: AccessLogEntryRow[] = [];
  let cursor: string | undefined;
  do {
    const page = await reviewer.listEntries({ recordTable: SETTING_TABLE, recordId: rowId, cursor });
    if (page.status === "failure") return undefined;
    entries.push(...page.value.entries);
    cursor = page.value.nextCursor;
  } while (cursor !== undefined);
  return entries;
}

/** How many saved changes the entries record: allowed settings entries, less those whose request then failed. */
function countOfSavedChanges(entries: readonly AccessLogEntryRow[]): number {
  const failedRequests = new Set(entries.filter((entry) => entry.outcome === "failed").map((entry) => entry.requestId));
  return entries.filter((entry) => SETTINGS_ACTIONS.includes(entry.action) && entry.outcome === "allowed"
    && !failedRequests.has(entry.requestId)).length;
}

/** The gap as an entry. Its id is made from the row and the time, so every page and every repeat names it the same. */
function gapOf(row: { id: string; key: string }, at: string, by: string): AccessLogEntryView {
  return {
    id: uuidOf(`gap:${row.id}:${at}`),
    time: new Date(Date.parse(at)).toISOString(),
    user: UUID.test(by) ? by.toLowerCase() : "unknown",
    requestId: NO_REQUEST,
    action: "settings-change",
    outcome: "gap",
    recordTable: SETTING_TABLE,
    recordIds: [row.id],
    settingKey: row.key,
  };
}

/** A stable uuid-shaped id from a text (the first 128 bits of its SHA-256). */
function uuidOf(text: string): string {
  const hex = createHash("sha256").update(text).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function uniqueById<Row extends { id: string }>(rows: readonly Row[]): Row[] {
  return rows.filter((row, index) => rows.findIndex((other) => other.id === row.id) === index);
}
