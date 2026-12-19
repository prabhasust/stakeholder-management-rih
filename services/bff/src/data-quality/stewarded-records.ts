// F-031 T039 (FR-003, FR-010, FR-029; data-model section 3): the stewarded records the signed-in user may open, read through F-006's
// read sequence as that user, so the store and the hub's own rule both decide every row and a masked field comes back `null`.
// A stewarded record is an external person, an organisation, an issue or a position that is not archived: archived records and
// internal people are left out here, once, so no list or count can include them. Counts are made over the rows returned and nothing
// else (FR-010): a record the user may not open is not in them, not even as a number.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import { personNameOf } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { QUALITY_FIELDS, isArchivedRow, isInternalPerson, isStewardedRecord, STEWARDED_TABLES, type StewardedType } from "./record-flags";

export interface StewardedRow { type: StewardedType; row: StoredRecord }

/**
 * Rows of every table, and whether every one of them was read (a read stops at its page limit rather than ask the store without end).
 * `departed` is the one place an internal person is let through: one the directory has marked Moved or Left, who is listed only on the
 * "Stale" list in the "all" view (FR-029). It is read with the same people, so it costs no store call, and it is not in `rows`: no
 * count, measure or other list can include it.
 */
export interface StewardedRecords { rows: StewardedRow[]; departed: StewardedRow[]; complete: boolean }

const TYPES: readonly StewardedType[] = ["person", "organisation", "issue", "position"];

/** What a record is called in a list: a person's full name, an organisation's name, an issue's or a position's title. */
export function nameOfRecord(type: StewardedType, row: StoredRecord): string {
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  if (type === "person") return personNameOf(row);
  return type === "organisation" ? text(row.name) : text(row.title);
}

export async function readStewardedRecords(reader: RegisterReader): Promise<ReadResult<StewardedRecords>> {
  const rows: StewardedRow[] = [];
  const departed: StewardedRow[] = [];
  let complete = true;
  for (const type of TYPES) {
    const read = await reader.listAll(STEWARDED_TABLES[type], { fields: QUALITY_FIELDS[type] });
    if (!read.ok) return read;
    complete &&= read.value.complete;
    for (const row of read.value.rows) {
      if (isStewardedRecord(type, row)) rows.push({ type, row });
      else if (isInternalPerson(type, row) && !isArchivedRow(row) && (row.personStatus === "moved" || row.personStatus === "left")) departed.push({ type, row });
    }
  }
  return { ok: true, value: { rows, departed, complete } };
}
