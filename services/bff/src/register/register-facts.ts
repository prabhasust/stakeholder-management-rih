// F-014 (FR-001, FR-003, FR-004, FR-012, FR-014, FR-016; research R-08): what the register shows about many
// stakeholders at once, each read once per batch with `whereIn` through F-006, as the signed-in user:
// - contact: the people's links and the interactions those links point at, for last contact and Roles seen;
// - artefacts: the commitments, issues, risks and documents the links point at, for the linked lists; a table is
//   skipped once every linked id has been found in an earlier one (interactions are read first);
// - owners: the stakeholders' relationship assignments, and the names of the hub users they name.
// Nothing here can see a row the user may not open: the store and F-006 drop it before it gets here.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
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

/** The people's links the user may open, and the interactions among the linked records the user may open. */
export async function contactOf(reader: RegisterReader, personIds: readonly string[]): Promise<ReadResult<ContactRows>> {
  if (personIds.length === 0) return { ok: true, value: { links: [], interactions: [] } };
  const links = await reader.listIn("link", "person", personIds, { fields: LINK_FIELDS });
  if (!links.ok) return links;
  const linkRows = links.value.map(linkRowOf);
  const artefactIds = [...new Set(linkRows.map((link) => link.artefact))];
  if (artefactIds.length === 0) return { ok: true, value: { links: linkRows, interactions: [] } };
  const interactions = await reader.listIn("interaction", "id", artefactIds, { fields: ["status"] });
  if (!interactions.ok) return interactions;
  return { ok: true, value: { links: linkRows, interactions: interactions.value.map((row) => ({ id: row.id, status: text(row.status) })) } };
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
  { table: "issue", list: "issues", fields: ["title", "status", "modifiedOn"], rowOf: (row) => ({ id: row.id, title: text(row.title), status: text(row.status), date: dateOf(row.modifiedOn) }) },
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
