// F-035 T016 (FR-002, FR-005, FR-008, FR-013; research R-09; data-model.md section 4): the user's record set, read as the
// user. Followed (the caller's own follow rows with `following: true`) and owned (a current primary or secondary owner of a
// person or organisation, by F-014's `currentAssignments`; the responsible person of an issue or commitment). A steward is
// not an owner. At most 500 followed and 500 owned records are considered; beyond that, or when the store cut a read short,
// `complete` is false and the screen says so (DEC-F035-06). Every record is then read as the user in `whereIn` batches of at
// most 100 ids, so a record the user may not open now drops out, and so does a soft-deleted one (FR-009). An archived record
// stays, so its "archived" entry can be shown. A commitment can be owned, never followed (FR-002).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import { currentAssignments } from "../register/owners";
import type { ReadResult } from "../register/visible-organisation";

export const FOLLOWED_CAP = 500;
export const OWNED_CAP = 500;
/** The most ids one `whereIn` takes. */
const IDS_PER_BATCH = 100;

export type SetTable = "person" | "organisation" | "issue" | "commitment";
export interface RecordRef {
  table: SetTable;
  id: string;
}

export interface RecordSet {
  followed: RecordRef[];
  owned: RecordRef[];
  /** False when a cap was reached or the store cut a read short: the set may be missing records. */
  complete: boolean;
}

const FOLLOWABLE: readonly string[] = ["person", "organisation", "issue"];
const STAKEHOLDER_TABLES: readonly string[] = ["person", "organisation"];

interface Candidates {
  refs: RecordRef[];
  complete: boolean;
}

/** Each record once, in the order first seen. */
function onceEach(refs: readonly RecordRef[]): RecordRef[] {
  const seen = new Set<string>();
  return refs.filter((ref) => !seen.has(`${ref.table}:${ref.id}`) && seen.add(`${ref.table}:${ref.id}`) !== undefined);
}

/** The first `cap` records, and whether any were cut off. */
function capped(refs: readonly RecordRef[], cap: number, readComplete: boolean): Candidates {
  return { refs: refs.slice(0, cap), complete: readComplete && refs.length <= cap };
}

async function followedCandidates(reader: RegisterReader, me: string): Promise<ReadResult<Candidates>> {
  const read = await reader.listAll("follow", { where: { follower: me, following: true }, fields: ["follower", "recordTable", "record", "following"] });
  if (!read.ok) return read;
  // A row that is not the caller's, or names a kind that cannot be followed (a commitment never can), adds nothing.
  const refs = read.value.rows
    .filter((row) => row.follower === me && FOLLOWABLE.includes(String(row.recordTable)) && typeof row.record === "string")
    .map((row) => ({ table: row.recordTable as SetTable, id: row.record as string }));
  return { ok: true, value: capped(onceEach(refs), FOLLOWED_CAP, read.value.complete) };
}

/**
 * The records an assignment's stakeholder may be. A write names it as `person:<id>` or `organisation:<id>`, but the store gives
 * it back as a bare id, which does not say which table it is in. A bare id is therefore tried as both: the read as the user
 * that follows (`onlyOpenable`) keeps only the table that really holds it, so a wrong guess adds nothing.
 */
function stakeholderRefsOf(text: unknown): RecordRef[] {
  const [first, second] = String(text).split(":");
  if (second !== undefined) return STAKEHOLDER_TABLES.includes(first) && second ? [{ table: first as SetTable, id: second }] : [];
  return first ? STAKEHOLDER_TABLES.map((table) => ({ table: table as SetTable, id: first })) : [];
}

async function ownedCandidates(reader: RegisterReader, me: string, now: Date): Promise<ReadResult<Candidates>> {
  const assignments = await reader.listAll("relationship-assignment", { where: { internalUser: me }, fields: ["stakeholder", "internalUser", "assignmentType", "end"] });
  if (!assignments.ok) return assignments;
  // Archived records are read too: an archived record keeps its entries, and its "archived" entry is one of them.
  const issues = await reader.listAll("issue", { where: { responsiblePerson: me }, fields: ["responsiblePerson"], includeArchived: true });
  if (!issues.ok) return issues;
  const commitments = await reader.listAll("commitment", { where: { responsiblePerson: me }, fields: ["responsiblePerson"], includeArchived: true });
  if (!commitments.ok) return commitments;

  const mine = assignments.value.rows.filter((row) => row.internalUser === me);
  const owners: StoredRecord[] = [...currentAssignments(mine, "primary-owner", now), ...currentAssignments(mine, "secondary", now)];
  const refs: RecordRef[] = [
    ...owners.flatMap((row) => stakeholderRefsOf(row.stakeholder)),
    ...issues.value.rows.map((row) => ({ table: "issue" as const, id: row.id })),
    ...commitments.value.rows.map((row) => ({ table: "commitment" as const, id: row.id })),
  ];
  const readComplete = assignments.value.complete && issues.value.complete && commitments.value.complete;
  return { ok: true, value: capped(onceEach(refs), OWNED_CAP, readComplete) };
}

/** The ids of one table that the user may open and that are not soft-deleted, read 100 ids at a time. */
async function openableIds(reader: RegisterReader, table: SetTable, ids: readonly string[]): Promise<ReadResult<Set<string>>> {
  const open = new Set<string>();
  // Only a commitment has a `removal`; the other three tables have no such field to ask for.
  const fields = table === "commitment" ? ["removal"] : [];
  for (let start = 0; start < ids.length; start += IDS_PER_BATCH) {
    const read = await reader.listIn(table, "id", ids.slice(start, start + IDS_PER_BATCH), { fields, includeArchived: true });
    if (!read.ok) return read;
    for (const row of read.value) if (row.removal !== "soft-deleted") open.add(row.id);
  }
  return { ok: true, value: open };
}

/** Keeps only the records the user may open now. */
async function onlyOpenable(reader: RegisterReader, refs: readonly RecordRef[]): Promise<ReadResult<RecordRef[]>> {
  const idsByTable = new Map<SetTable, string[]>();
  for (const ref of refs) idsByTable.set(ref.table, [...(idsByTable.get(ref.table) ?? []), ref.id]);
  const open = new Map<SetTable, Set<string>>();
  for (const [table, ids] of idsByTable) {
    const read = await openableIds(reader, table, ids);
    if (!read.ok) return read;
    open.set(table, read.value);
  }
  return { ok: true, value: refs.filter((ref) => open.get(ref.table)?.has(ref.id)) };
}

/**
 * The record set of the signed-in user. A failed read is returned as it is, never as an empty set. The followed and owned
 * lists may overlap; each record is read once.
 */
export async function recordSetOf(reader: RegisterReader, now: Date): Promise<ReadResult<RecordSet>> {
  const me = (await reader.user()).hubUserId;
  const followed = await followedCandidates(reader, me);
  if (!followed.ok) return followed;
  const owned = await ownedCandidates(reader, me, now);
  if (!owned.ok) return owned;

  const everyRecord = onceEach([...followed.value.refs, ...owned.value.refs]);
  const open = await onlyOpenable(reader, everyRecord);
  if (!open.ok) return open;
  const isOpen = (ref: RecordRef) => open.value.some((kept) => kept.table === ref.table && kept.id === ref.id);
  return {
    ok: true,
    value: {
      followed: followed.value.refs.filter(isOpen),
      owned: owned.value.refs.filter(isOpen),
      complete: followed.value.complete && owned.value.complete,
    },
  };
}
