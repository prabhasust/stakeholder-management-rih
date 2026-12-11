// F-035 T014, T039 (FR-008, FR-009, FR-011; data-model.md section 3): who may see a feed item. An item is listed only if the
// caller may open every record it names: the record, and the related record when it has one. Both are read as the user in
// batches of at most 100 ids (F-006 decides each row), and an item whose record did not come back is dropped, so a hidden
// record and a missing one look the same. A soft-deleted record gives no item (FR-009). An interaction must be confirmed and
// not removed: a draft, a capture item or an unconfirmed AI suggestion is never a source. An item's level is the higher of its
// record's and its related record's (FR-011), and a level that cannot be read is the most restrictive (P7).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { higherOf, SENSITIVITY_LEVELS, type Sensitivity } from "../../../../packages/access-model";
import { trustFieldsOf } from "../records/trust-facts";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import type { FeedEntry } from "./feed-sources";

const MOST_RESTRICTIVE: Sensitivity = "restricted";
const isLevel = (value: unknown): value is Sensitivity => (SENSITIVITY_LEVELS as readonly unknown[]).includes(value);
/** The most ids one `whereIn` on the id takes. */
const IDS_PER_BATCH = 100;

/** The higher of two levels; either one missing or not a level gives the most restrictive. */
export function higherLevel(first: Sensitivity | undefined, second: Sensitivity | undefined): Sensitivity {
  return isLevel(first) && isLevel(second) ? higherOf(first, second) : MOST_RESTRICTIVE;
}

/** The tables an item's record or related record can be in. */
export type ItemTable = "person" | "organisation" | "issue" | "commitment" | "interaction";

/** What the feed reads of each table: a name, and what the trust strip and the access rules need. */
const FIELDS: Record<ItemTable, string[]> = {
  person: ["fullName", "givenName", "familyName", "verified"],
  organisation: ["name", "verified"],
  issue: ["title"],
  commitment: ["title", "dueDate", "status", "removal", "responsiblePerson"],
  interaction: ["subject", "interactionType", "status", "removal"],
};
export const fieldsOf = (table: ItemTable): string[] => [...new Set([...FIELDS[table], "state", ...(table === "interaction" ? [] : trustFieldsOf(table))])];

/** Every record the entries name, keyed by `table:id`. */
export type ItemRecords = ReadonlyMap<string, StoredRecord>;
export const recordKey = (table: string, id: string): string => `${table}:${id}`;

/** The rows an entry names beyond its record: an activity entry's `related` record. */
export function relatedOf(entry: FeedEntry): { table: ItemTable; id: string } | undefined {
  const { relatedTable, related } = entry.row;
  return entry.itemKind === "change" && typeof relatedTable === "string" && typeof related === "string" ? { table: relatedTable as ItemTable, id: related } : undefined;
}

/** Reads the records the entries name, as the user, a batch of ids at a time. A failed read is returned, never an empty answer. */
export async function readItemRecords(reader: RegisterReader, entries: readonly FeedEntry[]): Promise<ReadResult<ItemRecords>> {
  const idsByTable = new Map<ItemTable, Set<string>>();
  const want = (table: ItemTable, id: string) => idsByTable.set(table, (idsByTable.get(table) ?? new Set<string>()).add(id));
  for (const entry of entries) {
    want(entry.record.table, entry.record.id);
    const related = relatedOf(entry);
    if (related) want(related.table, related.id);
  }
  const found = new Map<string, StoredRecord>();
  for (const [table, ids] of idsByTable) {
    const all = [...ids];
    for (let start = 0; start < all.length; start += IDS_PER_BATCH) {
      const read = await reader.listIn(table, "id", all.slice(start, start + IDS_PER_BATCH), { fields: fieldsOf(table), includeArchived: true });
      if (!read.ok) return read;
      for (const row of read.value) found.set(recordKey(table, row.id), row);
    }
  }
  return { ok: true, value: found };
}

/** An interaction is a source only when it is confirmed and not removed. */
const interactionIsSource = (row: StoredRecord): boolean => row.status === "confirmed" && (row.removal === null || row.removal === undefined);

/** Whether the caller may see this entry, and its level. `undefined` means the item is left out. */
export function levelOfEntry(entry: FeedEntry, records: ItemRecords): Sensitivity | undefined {
  const record = records.get(recordKey(entry.record.table, entry.record.id));
  if (record === undefined || record.removal === "soft-deleted") return undefined;
  const related = relatedOf(entry);
  if (related === undefined) return higherLevel(record.sensitivity as Sensitivity, record.sensitivity as Sensitivity);
  const relatedRow = records.get(recordKey(related.table, related.id));
  if (relatedRow === undefined || (related.table === "interaction" && !interactionIsSource(relatedRow))) return undefined;
  return higherLevel(record.sensitivity as Sensitivity, relatedRow.sensitivity as Sensitivity);
}
