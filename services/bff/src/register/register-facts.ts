// F-014 (FR-001, FR-003, FR-004, FR-012, FR-014, FR-016; research R-08): what the register shows about many
// stakeholders at once, each read once per batch with `whereIn` through F-006, as the signed-in user:
// - contact: the people's links and the interactions those links point at, for last contact and Roles seen;
// - artefacts: the commitments, issues, risks and documents the links point at, for the linked lists; a table is
//   skipped once every linked id has been found in an earlier one (interactions are read first);
// - owners: the stakeholders' relationship assignments, and the names of the hub users they name.
// Nothing here can see a row the user may not open: the store and F-006 drop it before it gets here.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { rememberDraftOwners } from "../access/access-reads";
import { lastContactOf, type ArtefactRow, type ArtefactRows, type InteractionRow, type LinkRow } from "./linked-records";
import type { RegisterReader } from "./register-reads";
import type { HubUserRef } from "./register-views";
import type { ReadResult } from "./visible-organisation";

/** The links of some people and the interactions they point at. */
export interface ContactRows {
  links: LinkRow[];
  interactions: InteractionRow[];
}

const LINK_FIELDS = ["person", "artefact", "role", "linkDate"];
const text = (value: unknown): string | null => (typeof value === "string" ? value : null);
/** A date or date-time as a date (the contract's `date`). */
const dateOf = (value: unknown): string | null => text(value)?.slice(0, 10) ?? null;

function linkRowOf(row: StoredRecord): LinkRow {
  return { id: row.id, person: String(row.person), artefact: String(row.artefact), role: text(row.role), linkDate: dateOf(row.linkDate) };
}

/** People in one read of their interactions: the same cap as a read of links by person (see `register-reads.ts`). */
const PEOPLE_PER_INTERACTION_READ = 30;

/**
 * CR-F025-08 (F-014's contactOf, internal; no public interface change): the interactions the people are linked to,
 * read first and in batches of people. F-006 checks every link it returns against the interaction it points at (is it
 * another user's draft?), and with nothing known it reads that interaction once per link, one store call each. Reading
 * the interactions first tells F-006 who owns each draft (`rememberDraftOwners`, as F-016 does), so those per-link
 * reads do not happen. What the user may not open is not in the reply and is still read as before.
 */
async function linkedInteractionsOf(reader: RegisterReader, personIds: readonly string[]): Promise<ReadResult<StoredRecord[]>> {
  const rows: StoredRecord[] = [];
  for (let start = 0; start < personIds.length; start += PEOPLE_PER_INTERACTION_READ) {
    const batch = personIds.slice(start, start + PEOPLE_PER_INTERACTION_READ);
    const read = await reader.listAll("interaction", { linkedPersonIn: batch, fields: ["status", "responsiblePerson"] });
    if (!read.ok) return read;
    rows.push(...read.value.rows);
  }
  rememberDraftOwners(reader.request, rows.map((row) => ({ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson })));
  return { ok: true, value: rows };
}

/**
 * The people's links the user may open, and the interactions among the linked records the user may open.
 * `datesOnly` (F-031 T115): the caller uses the result only to date the last contact (`lastContactByPerson`), so a link counts only
 * through an interaction read as the user below, and the second check need not read each link's artefact one by one.
 */
export async function contactOf(reader: RegisterReader, personIds: readonly string[], options: { datesOnly?: boolean } = {}): Promise<ReadResult<ContactRows>> {
  if (personIds.length === 0) return { ok: true, value: { links: [], interactions: [] } };
  const unique = [...new Set(personIds)];
  // `datesOnly` reads no interaction by person first: that read is paged over every interaction of the people (the slowest read of the
  // lead's summary), and its only use here is to spare the per-link reads, which `artefactsReadAgainAsTheUser` already spares. The
  // interactions are read once, by id, for the artefacts the links name (100 ids a call).
  const known = options.datesOnly ? { ok: true as const, value: [] as StoredRecord[] } : await linkedInteractionsOf(reader, unique);
  if (!known.ok) return known;
  const links = await reader.listIn("link", "person", unique, { fields: LINK_FIELDS }, options.datesOnly ? { artefactsReadAgainAsTheUser: true } : {});
  if (!links.ok) return links;
  const linkRows = links.value.map(linkRowOf);
  const knownIds = new Set(known.value.map((row) => row.id));
  const interactions = known.value.map((row) => ({ id: row.id, status: text(row.status) }));
  // A link to an interaction the first read did not return (or to another kind of record) is asked for by id, as before.
  const unknownIds = [...new Set(linkRows.map((link) => link.artefact))].filter((id) => !knownIds.has(id));
  if (unknownIds.length > 0) {
    const rest = await reader.listIn("interaction", "id", unknownIds, { fields: ["status"] });
    if (!rest.ok) return rest;
    interactions.push(...rest.value.map((row) => ({ id: row.id, status: text(row.status) })));
  }
  return { ok: true, value: { links: linkRows, interactions } };
}

/** Last contact per person: the latest link date on a confirmed interaction the user may open. */
export function lastContactByPerson(contact: ContactRows): Map<string, string | null> {
  const byPerson = new Map<string, LinkRow[]>();
  for (const link of contact.links) byPerson.set(link.person, [...(byPerson.get(link.person) ?? []), link]);
  return new Map([...byPerson.entries()].map(([person, links]) => [person, lastContactOf(links, contact.interactions)]));
}

/** The artefact tables a linked list shows, in the order they are read, with the fields each row needs. */
const ARTEFACT_TABLES: ReadonlyArray<{ table: TableName; list: keyof ArtefactRows; fields: string[]; rowOf: (row: StoredRecord) => ArtefactRow }> = [
  { table: "commitment", list: "commitments", fields: ["title", "status", "dueDate"], rowOf: (row) => ({ id: row.id, title: text(row.title), status: text(row.status), date: dateOf(row.dueDate) }) },
  // F-022 CR-F022-05: an issue row also gives its type and state of play, from the same read (no extra store call).
  {
    table: "issue", list: "issues", fields: ["title", "status", "modifiedOn", "issueType", "stateOfPlay"],
    rowOf: (row) => ({ id: row.id, title: text(row.title), status: text(row.status), issueType: text(row.issueType), stateOfPlay: text(row.stateOfPlay), date: dateOf(row.modifiedOn) }),
  },
  { table: "risk", list: "risks", fields: ["title", "status", "modifiedOn"], rowOf: (row) => ({ id: row.id, title: text(row.title), status: text(row.status), date: dateOf(row.modifiedOn) }) },
  {
    table: "document", list: "documents", fields: ["title", "documentType", "documentDate", "driveId", "driveItemId"],
    rowOf: (row) => ({
      id: row.id, title: text(row.title), documentType: text(row.documentType), documentDate: dateOf(row.documentDate), date: dateOf(row.documentDate),
      // F-024 CR-F024-06: where the file is, so the row can open the document page.
      driveId: text(row.driveId), driveItemId: text(row.driveItemId),
    }),
  },
];

/**
 * The commitments, issues, risks and documents the links point at that the user may open. Ids already found as
 * interactions are not asked again, and no table is read once every id has been found.
 */
export async function artefactsOf(reader: RegisterReader, contact: ContactRows): Promise<ReadResult<ArtefactRows>> {
  const rows: Record<keyof ArtefactRows, ArtefactRow[]> = { commitments: [], issues: [], risks: [], documents: [] };
  const found = new Set(contact.interactions.map((interaction) => interaction.id));
  let unmatched = [...new Set(contact.links.map((link) => link.artefact))].filter((id) => !found.has(id));
  for (const { table, list, fields, rowOf } of ARTEFACT_TABLES) {
    if (unmatched.length === 0) break;
    const read = await reader.listIn(table, "id", unmatched, { fields });
    if (!read.ok) return read;
    rows[list] = read.value.map(rowOf);
    const inThisTable = new Set(read.value.map((row) => row.id));
    unmatched = unmatched.filter((id) => !inThisTable.has(id));
  }
  return { ok: true, value: rows };
}

const ASSIGNMENT_FIELDS = ["stakeholder", "internalUser", "assignmentType", "start", "end"];

/** The relationship assignments of some stakeholders that the user may open, by stakeholder id. */
export async function assignmentsOf(reader: RegisterReader, stakeholderIds: readonly string[]): Promise<ReadResult<Map<string, StoredRecord[]>>> {
  const byStakeholder = new Map<string, StoredRecord[]>();
  if (stakeholderIds.length === 0) return { ok: true, value: byStakeholder };
  const read = await reader.listIn("relationship-assignment", "stakeholder", stakeholderIds, { fields: ASSIGNMENT_FIELDS });
  if (!read.ok) return read;
  for (const row of read.value) {
    const stakeholder = String(row.stakeholder);
    byStakeholder.set(stakeholder, [...(byStakeholder.get(stakeholder) ?? []), row]);
  }
  return { ok: true, value: byStakeholder };
}

/** The current primary owner's hub user id among one stakeholder's assignments, or undefined. */
export function primaryOwnerIdOf(assignments: readonly StoredRecord[], now: Date): string | undefined {
  const current = assignments.filter((row) => row.assignmentType === "primary-owner" && typeof row.internalUser === "string"
    && (typeof row.end !== "string" || Date.parse(row.end) > now.getTime()));
  current.sort((first, second) => String(second.start ?? "").localeCompare(String(first.start ?? "")) || first.id.localeCompare(second.id));
  return current[0] === undefined ? undefined : String(current[0].internalUser);
}

/**
 * Wording for an owner whose internal person the user cannot read (none synced yet, or not readable): the owner is
 * named, but not by a name the hub does not have (ASSUMPTION, recorded in implementation-notes).
 */
export const UNNAMED_HUB_USER = "Hub user";

/** The name on an internal person's record, or an empty string when it holds none. */
export function internalPersonName(row: StoredRecord): string {
  return text(row.fullName)?.trim() || [text(row.givenName), text(row.familyName)].filter(Boolean).join(" ");
}

/**
 * How each hub user is named: from their internal person record (every internal person is hub-wide and general, so
 * every role holder may read them, G2 decision 1).
 */
export async function hubUserNamesOf(reader: RegisterReader, hubUserIds: readonly string[]): Promise<ReadResult<(hubUserId: string) => HubUserRef>> {
  const names = new Map<string, string>();
  if (hubUserIds.length > 0) {
    const read = await reader.listIn("person", "hubUser", hubUserIds, { fields: ["fullName", "givenName", "familyName", "hubUser"], where: { personType: "internal" } });
    if (!read.ok) return read;
    for (const row of read.value) {
      const name = internalPersonName(row);
      if (typeof row.hubUser === "string" && name) names.set(row.hubUser, name);
    }
  }
  return { ok: true, value: (hubUserId) => ({ id: hubUserId, displayName: names.get(hubUserId) ?? UNNAMED_HUB_USER }) };
}
