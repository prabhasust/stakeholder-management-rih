// F-030 T013 (FR-006, FR-008, FR-010, FR-014, NFR-RF-01; data-model section 3): everything one pack reads, read as the signed-in user
// through F-006's reader, so a record the user may not open never arrives and is never counted. Direct links only. The result is a
// plain `BriefingWorld`; the section builders work from it and read nothing themselves.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { holdsAssessmentProfile } from "../relationships/assessment-rules";
import { hubUserNamesOf } from "../register/register-facts";
import { onceEach, STORE_PAGE_SIZE, type RegisterReader, type RowsRead } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { CAPS } from "./caps";

export type SubjectKind = "person" | "organisation" | "issue";
export type ArtefactTable = "interaction" | "issue" | "risk" | "position" | "commitment";
const ARTEFACT_TABLES: readonly ArtefactTable[] = ["interaction", "issue", "risk", "position", "commitment"];

/** A read that failed: the door turns it into the store's problem (503), never into an empty section. */
export class StoreReadFailed extends Error {
  public constructor(public readonly failure: ConnectorFailureResult) {
    super("A record read failed.");
    this.name = "StoreReadFailed";
  }
}

/** The pages a read of one kind may follow: 100 records a page, up to the per-kind cap. */
const PAGES_PER_KIND = Math.ceil(CAPS.read.recordsPerKind / STORE_PAGE_SIZE);
const PAGES_FOR_LINKS = Math.ceil(CAPS.read.linksPerPerson / STORE_PAGE_SIZE);
/** Facts every row carries, so the pack can name the highest level it draws on. */
const FACTS = ["scope", "sensitivity", "state"];

const LINK_FIELDS = [...FACTS, "person", "artefact", "linkType", "role", "linkDate"];
export const PERSON_FIELDS = [...FACTS, "fullName", "positionTitle", "organisation", "workEmail", "verified", "personType"];
const FIELDS: Record<ArtefactTable | "position-version" | "relationship-assignment" | "assessment" | "organisation" | "person" | "role", string[]> = {
  interaction: [...FACTS, "subject", "interactionType", "occurredAt", "status"],
  issue: [...FACTS, "title", "issueType", "stateOfPlay", "status"],
  risk: [...FACTS, "title", "rating", "status", "escalatedTo"],
  position: [...FACTS, "title", "currentApprovedVersion", "nextReviewDate", "issue"],
  commitment: [...FACTS, "title", "dueDate", "status", "responsiblePerson", "removal"],
  "position-version": [...FACTS, "position", "versionNumber", "body", "approvedOn"],
  "relationship-assignment": [...FACTS, "stakeholder", "internalUser", "assignmentType", "start", "end"],
  assessment: [...FACTS, "stakeholder", "statusRating", "assessedOn", "createdOn"],
  organisation: [...FACTS, "name", "verified"],
  person: PERSON_FIELDS,
  role: ["name", "side"],
};

/** What a pack is about. A meeting is read through its matched invitees, who are people (T027). */
export type PackKind = SubjectKind | "meeting";

export interface BriefingAsk {
  kind: PackKind;
  id: string;
  /** The first day of the time frame and today, as Canberra dates (`YYYY-MM-DD`). */
  from: string;
  today: string;
  roleIds: readonly string[];
}

/** What one pack reads, by kind. Every row is one the user may open. */
export interface BriefingWorld {
  ask: BriefingAsk;
  subject: StoredRecord;
  /** The people the pack is about: the subject person; nobody for an organisation or an issue. */
  people: StoredRecord[];
  /** Each person's links, to records that arrived, in id order, at most 500. */
  linksOfPerson: Map<string, StoredRecord[]>;
  artefacts: Record<ArtefactTable, Map<string, StoredRecord>>;
  /** The links of each in-frame interaction, in id order. */
  linksOfInteraction: Map<string, StoredRecord[]>;
  /** Key contacts and the people named on interactions, by id. */
  contacts: Map<string, StoredRecord>;
  /** The contacts the subject has: the people of an organisation, or the people linked to an issue. */
  subjectContacts: StoredRecord[];
  versions: Map<string, StoredRecord>;
  /** The positions of an issue subject. */
  positionsOfIssue: StoredRecord[];
  assignments: StoredRecord[];
  /** The latest assessments of the stakeholders, only when the user holds the column profile. */
  assessments: StoredRecord[];
  roleNames: Map<string, string>;
  ownerName: (hubUserId: string) => string;
  /** Whether a read was cut short by a read cap, so the pack can say it is shortened. */
  readCapReached: boolean;
}

const byId = (first: StoredRecord, second: StoredRecord) => (first.id < second.id ? -1 : first.id > second.id ? 1 : 0);

async function listed(read: Promise<ReadResult<RowsRead>>): Promise<RowsRead> {
  const result = await read;
  if (!result.ok) throw new StoreReadFailed(result.failure);
  return result.value;
}
async function listedIn(read: Promise<ReadResult<StoredRecord[]>>): Promise<StoredRecord[]> {
  const result = await read;
  if (!result.ok) throw new StoreReadFailed(result.failure);
  return result.value;
}

/** The roles the user may open, by id. A chosen role must be one of these and on the stakeholder side (the door checks). */
export async function readRoles(reader: RegisterReader): Promise<StoredRecord[]> {
  return (await listed(reader.listAll("role", { fields: FIELDS.role }))).rows;
}

/** The subject row, or undefined when it is missing or the user may not open it (the door answers both with 404). */
export async function readSubject(reader: RegisterReader, kind: SubjectKind, id: string): Promise<StoredRecord | undefined> {
  const result = await reader.readOne(kind, id, FIELDS[kind]);
  if (!result.ok) throw new StoreReadFailed(result.failure);
  return result.value;
}

async function readLinksOf(reader: RegisterReader, field: "person" | "artefact", id: string): Promise<{ rows: StoredRecord[]; capped: boolean }> {
  const read = await listed(reader.listAll("link", { where: { [field]: id }, fields: LINK_FIELDS }, PAGES_FOR_LINKS));
  const rows = onceEach(read.rows).sort(byId);
  return { rows, capped: !read.complete };
}

/** The records of each artefact kind that the links point at and the user may open. A link to anything else is dropped. */
async function readArtefacts(reader: RegisterReader, ids: readonly string[]): Promise<Record<ArtefactTable, Map<string, StoredRecord>>> {
  const found = Object.fromEntries(ARTEFACT_TABLES.map((table) => [table, new Map<string, StoredRecord>()])) as Record<ArtefactTable, Map<string, StoredRecord>>;
  for (const table of ARTEFACT_TABLES) {
    for (const row of await listedIn(reader.listIn(table, "id", ids, { fields: FIELDS[table] }))) {
      // A removed commitment is on no list, so it is on no pack (F-021).
      if (table === "commitment" && (row.removal === "archived" || row.removal === "soft-deleted")) continue;
      found[table].set(row.id, row);
    }
  }
  return found;
}

/** Calendar days between two `YYYY-MM-DD` dates are compared as text; the dates sort the same as the days they name. */
const dayOf = (instant: unknown): string => String(instant ?? "").slice(0, 10);
const isLowerCaseEqual = (first: unknown, second: unknown) => String(first).toLowerCase() === String(second).toLowerCase();

export const linkRoleOf = (link: StoredRecord): string => String(link.role ?? "").toLowerCase();

/** Whether an interaction is one a pack may draw on: confirmed, in the time frame, and (with a role filter) with a chosen role on a link. */
export function interactionIsInFrame(world: Pick<BriefingWorld, "ask" | "linksOfInteraction">, row: StoredRecord): boolean {
  const day = dayOf(row.occurredAt);
  if (row.status !== "confirmed" || day < world.ask.from || day > world.ask.today) return false;
  if (world.ask.roleIds.length === 0) return true;
  return (world.linksOfInteraction.get(row.id) ?? []).some((link) => world.ask.roleIds.some((role) => isLowerCaseEqual(role, link.role)));
}

/**
 * Reads the world of one pack. Throws `StoreReadFailed` when the store fails, so a failure is never taken for "none recorded".
 * The caller has already found the subject (and so knows the user may open it). For a meeting, `subject` stands for the event and
 * `invitees` are the people matched to its invitees; the pack is the union over them, a record two of them share listed once.
 */
export async function readWorld(reader: RegisterReader, ask: BriefingAsk, subject: StoredRecord, invitees: readonly StoredRecord[] = []): Promise<BriefingWorld> {
  const personLike = ask.kind === "person" || ask.kind === "meeting";
  const people = ask.kind === "person" ? [subject] : ask.kind === "meeting" ? [...invitees] : [];
  let readCapReached = false;

  // Contacts: the people of an organisation, or the people linked to an issue.
  const contacts = new Map<string, StoredRecord>(people.map((person) => [person.id, person]));
  let subjectContacts: StoredRecord[] = [];
  if (ask.kind === "organisation") {
    const read = await listed(reader.listAll("person", { where: { organisation: ask.id, personType: "external" }, fields: PERSON_FIELDS }, PAGES_PER_KIND));
    readCapReached ||= !read.complete;
    subjectContacts = onceEach(read.rows);
  } else if (ask.kind === "issue") {
    const issueLinks = await readLinksOf(reader, "artefact", ask.id);
    subjectContacts = onceEach(await listedIn(reader.listIn("person", "id", issueLinks.rows.map((link) => String(link.person)), { fields: PERSON_FIELDS })));
  }
  for (const contact of subjectContacts) contacts.set(contact.id, contact);

  // Links: from each person whose roles or records the pack reads. A link whose record the user may not open is dropped below.
  const linksOfPerson = new Map<string, StoredRecord[]>();
  for (const person of personLike ? people : subjectContacts) {
    const links = await readLinksOf(reader, "person", person.id);
    readCapReached ||= links.capped;
    linksOfPerson.set(person.id, links.rows);
  }

  const artefactIds = [...new Set([...linksOfPerson.values()].flat().map((link) => String(link.artefact)))];
  const artefacts = await readArtefacts(reader, artefactIds);
  const arrived = (link: StoredRecord) => ARTEFACT_TABLES.some((table) => artefacts[table].has(String(link.artefact)));
  for (const [personId, links] of linksOfPerson) linksOfPerson.set(personId, links.filter(arrived).slice(0, CAPS.read.linksPerPerson));

  // The interactions that could be in the frame; their links decide the role filter and the "People" of each line.
  const candidates = [...artefacts.interaction.values()].filter((row) => row.status === "confirmed" && dayOf(row.occurredAt) >= ask.from && dayOf(row.occurredAt) <= ask.today);
  const linksOfInteraction = new Map<string, StoredRecord[]>();
  for (const row of await listedIn(reader.listIn("link", "artefact", candidates.map((one) => one.id), { fields: LINK_FIELDS }))) {
    const key = String(row.artefact);
    linksOfInteraction.set(key, [...(linksOfInteraction.get(key) ?? []), row]);
  }
  for (const [key, links] of linksOfInteraction) linksOfInteraction.set(key, onceEach(links).sort(byId));

  // The people named on those interactions, for each line's "People".
  const namedIds = [...new Set([...linksOfInteraction.values()].flat().map((link) => String(link.person)))].filter((id) => !contacts.has(id));
  for (const row of await listedIn(reader.listIn("person", "id", namedIds, { fields: PERSON_FIELDS }))) contacts.set(row.id, row);

  // Positions and the version each one has approved.
  const positionsOfIssue = ask.kind === "issue" ? onceEach((await listed(reader.listAll("position", { where: { issue: ask.id }, fields: FIELDS.position }, PAGES_PER_KIND))).rows) : [];
  const positions = [...artefacts.position.values(), ...positionsOfIssue];
  const versionIds = positions.map((row) => String(row.currentApprovedVersion ?? "")).filter((id) => id !== "");
  const versions = new Map((await listedIn(reader.listIn("position-version", "id", versionIds, { fields: FIELDS["position-version"] }))).map((row) => [row.id, row]));

  // Who owns the stakeholder, and how the owners are named.
  const stakeholders = personLike ? people : ask.kind === "organisation" ? [subject] : [];
  const assignments: StoredRecord[] = [];
  for (const stakeholder of stakeholders) {
    const read = await listed(reader.listAll("relationship-assignment", { where: { stakeholder: stakeholder.id }, fields: FIELDS["relationship-assignment"] }, 1));
    assignments.push(...onceEach(read.rows).filter((row) => row.end === undefined || row.end === null || row.end === ""));
  }
  const names = await hubUserNamesOf(reader, [...new Set([
    ...assignments.map((row) => String(row.internalUser)), ...[...artefacts.commitment.values()].map((row) => String(row.responsiblePerson ?? "")),
  ].filter((id) => id !== ""))]);
  if (!names.ok) throw new StoreReadFailed(names.failure);

  // Assessments are read only for a holder of the column profile; for anyone else nothing is asked of the store (FR-007).
  const assessments: StoredRecord[] = [];
  if (holdsAssessmentProfile(await reader.user())) {
    for (const stakeholder of stakeholders) assessments.push(...(await listed(reader.listAll("assessment", { where: { stakeholder: stakeholder.id }, fields: FIELDS.assessment }, 2))).rows);
  }

  const roleNames = new Map((await readRoles(reader)).map((row) => [row.id.toLowerCase(), String(row.name ?? "")]));
  return {
    ask, subject, people, linksOfPerson, artefacts, linksOfInteraction, contacts, subjectContacts, versions, positionsOfIssue, assignments, assessments, roleNames,
    ownerName: (hubUserId) => names.value(hubUserId).displayName, readCapReached,
  };
}
