// F-024 (FR-021; data-model §5): the history rows of a document. A row is written in the same change set as the change
// it records, and is never changed or deleted (RS-26). One row per changed field.
// A row's id is worked out from the document, what happened and the version it happened to, so a write that is sent
// again (a lost reply, a retry) names the same row and cannot record one change twice.
//
// The history door (T091) reads a document's rows as the user. An entry that names a linked record or person the user
// may not open is left out and not counted (FR-022); the rows are given newest first.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { uuidVersion5 } from "../assistant/document-log-id";
import { recordDoorFieldsOf } from "../records/record-door-fields";
import { hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { kindWordOfTable, type RecordKindWord } from "./document-kinds";
import type { RecordRef } from "./document-page";
import { UPLOAD_ID_NAMESPACE } from "./upload-id";

export type HistoryAction =
  | "uploaded" | "changed" | "linked" | "unlinked" | "person-linked" | "person-unlinked" | "responsible-changed"
  | "soft-deleted" | "archived" | "label-retried";

export interface HistoryEntry {
  action: HistoryAction;
  field?: "title" | "documentType" | "documentDate" | "topics" | "responsiblePerson";
  fromValue?: string | null;
  toValue?: string | null;
  linkedTable?: string;
  linkedRecord?: string;
}

/** The longest from or to value a row holds (data-model §5). */
const MOST_VALUE = 400;
const cut = (value: string | null | undefined) => (value === undefined || value === null ? null : value.slice(0, MOST_VALUE));

/**
 * One history row as a change-set write.
 * @param happenedTo the document's version the change was made to ("new" for the upload), so the id repeats with the change
 */
export function historyWrite(documentId: string, happenedTo: string, entry: HistoryEntry, actedBy: string, actedOn: Date): ChangeSetWrite {
  const name = [documentId, happenedTo, entry.action, entry.field ?? "", entry.linkedRecord ?? ""].join("|");
  return {
    action: "create", table: "document-history", id: uuidVersion5(UPLOAD_ID_NAMESPACE, name),
    fields: {
      document: documentId, action: entry.action, field: entry.field ?? null, fromValue: cut(entry.fromValue), toValue: cut(entry.toValue),
      linkedTable: entry.linkedTable ?? null, linkedRecord: entry.linkedRecord ?? null, actedBy, actedOn: actedOn.toISOString(),
    },
  };
}

// ---- reading the history (T091) ----------------------------------------------------------------------------------

/** One history entry as the contract HistoryEntry gives it. */
export interface HistoryEntryView {
  action: string;
  field: string | null;
  from: string | null;
  to: string | null;
  linked: RecordRef | null;
  by: HubUserRef;
  on: string;
}

const HISTORY_FIELDS = ["action", "field", "fromValue", "toValue", "linkedTable", "linkedRecord", "actedBy", "actedOn"];
/** History rows asked for in one store page. */
const HISTORY_PAGE = 100;

const textOf = (value: unknown) => (typeof value === "string" ? value : "");
const textOrNull = (value: unknown) => (typeof value === "string" ? value : null);

/**
 * FR-022: the entries the user may see. An entry naming a record or person is kept only when `mayOpenRecord` says the
 * user may open it; an entry naming none is always kept.
 */
export function historyEntriesShown<Entry extends Record<string, unknown>>(entries: readonly Entry[], mayOpenRecord: (recordId: string) => boolean): Entry[] {
  return entries.filter((entry) => typeof entry.linkedRecord !== "string" || entry.linkedRecord === "" || mayOpenRecord(entry.linkedRecord));
}

/**
 * Newest first. Rows with the same time (one change set, or a day of seeded rows) are given the later-written first:
 * the store lists rows in the order they were written, so that order is turned round before the stable sort by time.
 */
export function newestFirst<Row extends Record<string, unknown>>(rows: readonly Row[]): Row[] {
  return [...rows].reverse().sort((a, b) => Date.parse(textOf(b.actedOn)) - Date.parse(textOf(a.actedOn)));
}

/** The records and people the rows name that the user may open, by lower-case id: one read for each record kind. */
async function linkedRecordsShown(reader: RegisterReader, rows: readonly StoredRecord[]): Promise<ReadResult<Map<string, RecordRef>>> {
  const idsOfKind = new Map<RecordKindWord, Set<string>>();
  for (const row of rows) {
    const kind = kindWordOfTable(textOf(row.linkedTable));
    const id = textOf(row.linkedRecord).toLowerCase();
    if (kind === undefined || id === "") continue;
    idsOfKind.set(kind, (idsOfKind.get(kind) ?? new Set()).add(id));
  }
  const shown = new Map<string, RecordRef>();
  for (const [kind, ids] of idsOfKind) {
    const titleField = recordDoorFieldsOf(kind)?.nameField;
    if (titleField === undefined) continue;
    // The seven kind words are also the canonical table names. A record the user may not open is not returned.
    const read = await reader.listIn(kind as TableName, "id", [...ids], { fields: [titleField], includeArchived: true });
    if (!read.ok) return read;
    for (const record of read.value) {
      shown.set(record.id.toLowerCase(), { table: kind, recordId: record.id, title: textOf(record[titleField]).slice(0, 200) });
    }
  }
  return { ok: true, value: shown };
}

/** The history of a document the user may open, as they may see it, newest first. */
export async function visibleHistoryOf(reader: RegisterReader, documentId: string): Promise<ReadResult<HistoryEntryView[]>> {
  const read = await reader.listAll("document-history", { where: { document: documentId }, fields: HISTORY_FIELDS, pageSize: HISTORY_PAGE });
  if (!read.ok) return read;
  const linked = await linkedRecordsShown(reader, read.value.rows);
  if (!linked.ok) return linked;
  const shown = newestFirst(historyEntriesShown(read.value.rows, (recordId) => linked.value.has(recordId.toLowerCase())));
  const names = await hubUserNamesOf(reader, [...new Set(shown.map((row) => textOf(row.actedBy)).filter((id) => id !== ""))]);
  if (!names.ok) return names;
  return {
    ok: true,
    value: shown.map((row) => ({
      action: textOf(row.action), field: textOrNull(row.field), from: textOrNull(row.fromValue), to: textOrNull(row.toValue),
      linked: linked.value.get(textOf(row.linkedRecord).toLowerCase()) ?? null,
      by: names.value(textOf(row.actedBy)), on: textOf(row.actedOn),
    })),
  };
}
