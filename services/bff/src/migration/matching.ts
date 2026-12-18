// F-033 T042 (FR-005, FR-006, FR-007, FR-008; data-model §1.2 and §1.5; FS-REG-02): what the check step asks of the hub about one row.
// Every read here is made as the steward through the register reader, so a record the steward may not open is never found, never a
// match target and never named (FR-005, FS-ACC-03). A person row with no visible match is `new`, whether or not a hidden record exists.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { emptyDuplicateCache, likelyDuplicates, normalised, type DuplicateCache, type DuplicateMatch } from "../register/duplicates";
import { organisationRowOf, type RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";

type Read<Value> = ReadResult<Value>;

/** The person fields a conflict line may name: the hub fields the templates fill that can differ between sources. */
export const CONFLICT_FIELDS = ["positionTitle", "workEmail", "workPhone"] as const;
type ConflictField = (typeof CONFLICT_FIELDS)[number];

/** One difference as it is stored on the row (the door adds the row id when it answers). */
export interface StoredConflictLine {
  recordKind: "person" | "organisation";
  record: string;
  recordName: string;
  field: ConflictField;
  spreadsheetValue?: string;
  ariaValue?: string;
  hubValue: string;
  kept: "spreadsheet" | "hub";
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

/** A name held twice stays with the lowest id, so the result never depends on read order. */
function byNormalisedName(rows: readonly StoredRecord[]): Map<string, string> {
  const byName = new Map<string, string>();
  for (const row of [...rows].sort((first, second) => first.id.localeCompare(second.id))) {
    const key = normalised(row.name);
    if (key !== "" && !byName.has(key)) byName.set(key, row.id);
  }
  return byName;
}

/** The organisations the steward may open, by their normalised name. */
export async function organisationsByName(reader: RegisterReader): Promise<Read<Map<string, string>>> {
  const read = await reader.listAll("organisation", { fields: ["name"] });
  if (!read.ok) return read;
  return { ok: true, value: byNormalisedName(read.value.rows) };
}

/**
 * The organisations by name, and the cache that lets every row of one check step be matched without a search of its own
 * (NFR-PERF-10). One read gives both. The cache holds the organisations only when that read was complete.
 */
export async function organisationsAndCache(reader: RegisterReader): Promise<Read<{ byName: Map<string, string>; cache: DuplicateCache }>> {
  const read = await reader.listAll("organisation", { fields: ["name", "parentOrganisation", "state"] });
  if (!read.ok) return read;
  const cache = emptyDuplicateCache();
  if (read.value.complete) {
    cache.organisations = read.value.rows;
    for (const row of read.value.rows) cache.known.set(row.id, organisationRowOf(row));
  }
  return { ok: true, value: { byName: byNormalisedName(read.value.rows), cache } };
}

/** The fields of a person that matching and conflict lines read. */
export const MATCHING_PERSON_FIELDS = ["fullName", "givenName", "familyName", "workEmail", "organisation", "positionTitle", "workPhone"];

/** Reads the people the steward may open once, the first time a person row needs them. Left out when the read was cut short. */
export async function withPeople(reader: RegisterReader, cache: DuplicateCache): Promise<Read<void>> {
  if (cache.people !== undefined) return { ok: true, value: undefined };
  const read = await reader.listAll("person", { fields: MATCHING_PERSON_FIELDS });
  if (!read.ok) return read;
  if (read.value.complete) cache.people = read.value.rows;
  return { ok: true, value: undefined };
}

export interface PersonInput {
  givenName: string;
  familyName: string;
  workEmail: string;
  organisationId: string;
}

/**
 * The people the steward may open that this row could be. F-014's rule (same work email, or same full name under the same
 * top organisation), plus one rule of this feature: a given name that is a single initial ("C Dowling") could be anyone with that
 * surname and that first letter, so each of them is a candidate. ASSUMPTION: the initial rule does not ask for the same
 * organisation, because the pack's ambiguous plant (ARIA-P-003) has its two candidates in different organisation units.
 */
export async function personCandidates(reader: RegisterReader, input: PersonInput, cache?: DuplicateCache): Promise<Read<DuplicateMatch[]>> {
  const fullName = `${input.givenName} ${input.familyName}`.trim();
  const found = await likelyDuplicates(reader, { kind: "person", fullName, workEmail: input.workEmail, organisation: input.organisationId }, cache);
  if (!found.ok) return found;
  const candidates = new Map(found.value.map((match) => [match.id, match]));
  const initial = normalised(input.givenName);
  if (initial.length === 1 && input.familyName.trim() !== "") {
    const surname = input.familyName.trim();
    const sameSurname = cache?.people
      ? { ok: true as const, value: { rows: cache.people.filter((row) => row.familyName === surname) } }
      : await reader.listAll("person", { where: { familyName: surname }, fields: ["fullName", "givenName"] }, 5);
    if (!sameSurname.ok) return sameSurname;
    for (const row of sameSurname.value.rows) {
      if (normalised(row.givenName).startsWith(initial) && !candidates.has(row.id)) {
        candidates.set(row.id, { id: row.id, kind: "person", displayName: text(row.fullName), reason: "same-name-and-organisation" });
      }
    }
  }
  return { ok: true, value: [...candidates.values()].sort((first, second) => first.id.localeCompare(second.id)) };
}

/** The organisations the steward may open that have this name. */
export const organisationCandidates = (reader: RegisterReader, name: string, cache?: DuplicateCache): Promise<Read<DuplicateMatch[]>> =>
  likelyDuplicates(reader, { kind: "organisation", name }, cache);

const same = (first: string, second: string): boolean => normalised(first) === normalised(second);

/**
 * The lines for one person row that matched a hub record (FR-007). A line exists only where the hub already holds a value and the
 * row holds a different one: a value that fills an empty hub field is gap-fill and not a conflict. The hub value is never changed
 * (A-05). When the spreadsheet has a value for the same person, that value is the one kept (spreadsheet first, FS-MIG-04).
 */
export function conflictLinesOf(
  source: "aria-extract" | "se-master-spreadsheet", rowData: Record<string, string>, hubRecord: StoredRecord, spreadsheetData: Record<string, string> | undefined,
): StoredConflictLine[] {
  const lines: StoredConflictLine[] = [];
  for (const field of CONFLICT_FIELDS) {
    const rowValue = (rowData[field] ?? "").trim();
    const hubValue = text(hubRecord[field]).trim();
    if (rowValue === "" || hubValue === "" || same(rowValue, hubValue)) continue;
    const base = { recordKind: "person" as const, record: hubRecord.id, recordName: text(hubRecord.fullName), field, hubValue };
    if (source === "se-master-spreadsheet") {
      // The spreadsheet loads first and fills gaps only, so against a held value the hub's is what stays.
      lines.push({ ...base, spreadsheetValue: rowValue, kept: "hub" });
      continue;
    }
    const spreadsheetValue = (spreadsheetData?.[field] ?? "").trim();
    lines.push({ ...base, ariaValue: rowValue, ...(spreadsheetValue !== "" ? { spreadsheetValue } : {}), kept: spreadsheetValue !== "" ? "spreadsheet" : "hub" });
  }
  return lines;
}
