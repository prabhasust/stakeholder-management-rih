// F-021 T069 (FR-017, FR-023 to FR-025, FR-028; data-model.md sections 6 and 7): one commitment as the signed-in user may
// see it, and one row of a list. Every list below is read as that user, so a hidden person, source or history line is
// neither returned nor counted. The rules for overdue and the board column are the shared package's (ADR-F021-03).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type Sensitivity, type UserAccess } from "../../../../packages/access-model";
import { boardColumn, dueState, pinnedGroup, type BoardColumn, type DueState, type PinnedGroup } from "../../../../packages/commitment-rules";
import { withQuestionLogged } from "../access/access-logging-steps";
import { factsOf, hiddenFieldsOf, storeTableOf } from "../access/record-facts";
import { hubUserNamesOf, UNNAMED_HUB_USER } from "../register/register-facts";
import { STORE_PAGE_SIZE, type RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { rolesOf, type RoleRef } from "../risks/risk-reference";
import type { Removal } from "../interactions/removal";

export type CommitmentStatus = "open" | "in-progress" | "done" | "cancelled";
export interface PersonRef { id: string; displayName: string }
export interface LinkedPerson { linkId: string; version: string; person: PersonRef; role: RoleRef; linkDate: string }
export type MadeTo = { state: "none" | "hidden" } | { state: "named"; person: PersonRef; more: number };
export interface SourceRef { id: string; subject: string; occurredAt: string }
export interface HistoryEntry { field: "due-date" | "owner" | "status"; fromValue: string | null; toValue: string | null; closureNote: string | null; actedBy: HubUserRef; actedOn: string }
export interface CommitmentActions {
  mayEdit: boolean; mayChangeStatus: boolean; mayChangeOwner: boolean; maySoftDelete: boolean; mayArchive: boolean; mayRestore: boolean;
  moveTargets: Array<"open" | "in-progress" | "done">;
}
export interface CommitmentRow {
  id: string; title: string; madeBy: "client" | "stakeholder"; owner: HubUserRef; dueDate: string; status: CommitmentStatus; dueState: DueState;
  pinnedGroup: PinnedGroup | null; boardColumn: BoardColumn | null; sensitivity: Sensitivity;
}
export interface CommitmentRecordView {
  id: string; version: string; title: string; madeBy: "client" | "stakeholder"; description: string | null; dueDate: string; status: CommitmentStatus;
  dueState: DueState; closureNote: string | null; closed: { by: HubUserRef; on: string } | null; owner: HubUserRef;
  consulted: HubUserRef[]; informed: HubUserRef[]; people: LinkedPerson[]; madeTo: MadeTo; source: SourceRef | null; history: HistoryEntry[];
  counts: { people: number; history: number }; sensitivity: Sensitivity; removal: Removal | null;
  maskedFields: Array<"description" | "closureNote" | "historyClosureNote">; actions: CommitmentActions;
}

export const COMMITMENT_FIELDS = [
  "title", "madeBy", "description", "dueDate", "status", "closureNote", "closedBy", "closedOn", "responsiblePerson", "sourceInteraction",
  "removal", "dueDateSetOn", "scope", "sensitivity", "state",
];
/** A page lists at most this many links and history lines (contract maxItems 40 and 200): one and two store pages. */
const PAGES_FOR_LINKS = 1;
const PAGES_FOR_HISTORY = 2;
const HIDDEN_NAME = "Hidden";

const textOrNull = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);
export const removalOf = (row: StoredRecord): Removal | null => (row.removal === "archived" || row.removal === "soft-deleted" ? row.removal : null);
export const isRemovedRow = (row: StoredRecord) => removalOf(row) !== null;

export const statusOf = (row: StoredRecord): CommitmentStatus =>
  row.status === "in-progress" || row.status === "done" || row.status === "cancelled" ? row.status : "open";

/** The facts the shared rules need of a stored commitment. A removed commitment is on no list, so its due state is none. */
export const dueFactsOf = (row: StoredRecord) => ({ dueDate: String(row.dueDate), status: statusOf(row) });

/**
 * F-006's facts for removing this commitment as one kind (CR-F021-02 A). Its own `removal` is left out: one that is
 * already removed is answered by the door, after the right of the kind asked for is decided.
 */
export const removalFacts = (row: StoredRecord, removalKind: "soft-delete" | "archive") => ({ ...factsOf("commitment", row), removal: undefined, removalKind });

/**
 * The buttons to show. Each door decides again; this only avoids offering what would be refused. A removed commitment takes
 * no change but a restore, and a restore is the right of the kind that removed it.
 */
export function actionsOf(user: UserAccess, row: StoredRecord): CommitmentActions {
  const facts = factsOf("commitment", row);
  const removal = removalOf(row);
  const mayEdit = removal === null && decideAction(user, "edit", facts).allowed;
  const status = statusOf(row);
  return {
    mayEdit, mayChangeStatus: mayEdit, mayChangeOwner: mayEdit,
    maySoftDelete: removal === null && decideAction(user, "delete", removalFacts(row, "soft-delete")).allowed,
    mayArchive: removal === null && decideAction(user, "delete", removalFacts(row, "archive")).allowed,
    mayRestore: removal !== null && decideAction(user, "delete", facts).allowed,
    moveTargets: mayEdit ? (["open", "in-progress", "done"] as const).filter((target) => target !== status) : [],
  };
}

/** One row of a list or of the board, for a commitment the user has just been allowed to read. */
export function commitmentRowOf(row: StoredRecord, today: string, ownerRef: (hubUserId: string) => HubUserRef): CommitmentRow {
  const facts = dueFactsOf(row);
  const state = dueState(facts, today);
  return {
    id: row.id, title: String(row.title ?? ""), madeBy: row.madeBy === "stakeholder" ? "stakeholder" : "client", owner: ownerRef(String(row.responsiblePerson)),
    dueDate: facts.dueDate, status: facts.status, dueState: state, pinnedGroup: pinnedGroup(state), boardColumn: boardColumn(facts, today),
    sensitivity: row.sensitivity as Sensitivity,
  };
}

/** The rows of a page of commitments, with the owners named together (one read for the page). */
export async function commitmentRowsOf(reader: RegisterReader, rows: readonly StoredRecord[], today: string): Promise<ReadResult<CommitmentRow[]>> {
  const owners = await hubUserNamesOf(reader, [...new Set(rows.map((row) => String(row.responsiblePerson)))]);
  if (!owners.ok) return owners;
  return { ok: true, value: rows.map((row) => commitmentRowOf(row, today, owners.value)) };
}

interface ChildRows { links: StoredRecord[]; history: StoredRecord[]; consulted: StoredRecord[]; informed: StoredRecord[] }

async function childRowsOf(reader: RegisterReader, commitmentId: string): Promise<ReadResult<ChildRows>> {
  const links = await reader.listAll("link", { where: { artefact: commitmentId }, fields: ["person", "artefact", "role", "linkDate"], pageSize: STORE_PAGE_SIZE }, PAGES_FOR_LINKS);
  if (!links.ok) return links;
  const history = await reader.listAll("commitment-history", {
    where: { commitment: commitmentId }, fields: ["commitment", "field", "fromValue", "toValue", "closureNote", "actedBy", "actedOn"], pageSize: STORE_PAGE_SIZE,
  }, PAGES_FOR_HISTORY);
  if (!history.ok) return history;
  const consulted = await relatedOf(reader, commitmentId, "consulted");
  if (!consulted.ok) return consulted;
  const informed = await relatedOf(reader, commitmentId, "informed");
  if (!informed.ok) return informed;
  return { ok: true, value: { links: links.value.rows, history: history.value.rows, consulted: consulted.value, informed: informed.value } };
}

/** The people one relationship holds that the user may open. A failed read is the read's own failure. */
async function relatedOf(reader: RegisterReader, commitmentId: string, relationship: "consulted" | "informed"): Promise<ReadResult<StoredRecord[]>> {
  const read = await reader.request.store.listRelated("commitment", commitmentId, relationship, { fields: ["hubUser", "fullName", "personType"] });
  return read.status === "success" ? { ok: true, value: read.value.records } : { ok: false, failure: read };
}

/** The linked people the user may open, by name, with their role. */
async function linkedPeopleOf(reader: RegisterReader, links: readonly StoredRecord[]): Promise<ReadResult<{ people: LinkedPerson[]; externals: LinkedPerson[] }>> {
  if (links.length === 0) return { ok: true, value: { people: [], externals: [] } };
  const people = await reader.listIn("person", "id", links.map((link) => String(link.person)), { fields: ["fullName", "personType"], includeArchived: true });
  if (!people.ok) return people;
  const roles = await rolesOf(reader);
  if (!roles.ok) return roles;
  const personById = new Map(people.value.map((row) => [row.id, row]));
  const roleById = new Map(roles.value.map((role) => [role.id, role]));
  const linked = links.flatMap((link): Array<LinkedPerson & { external: boolean }> => {
    const person = personById.get(String(link.person));
    const role = roleById.get(String(link.role));
    if (person === undefined || role === undefined) return [];
    return [{
      linkId: link.id, version: String(link.version), person: { id: person.id, displayName: textOrNull(person.fullName) ?? UNNAMED_HUB_USER }, role,
      linkDate: String(link.linkDate ?? "").slice(0, 10), external: person.personType === "external",
    }];
  });
  const ordered = linked.sort((first, second) => first.linkDate.localeCompare(second.linkDate) || first.linkId.localeCompare(second.linkId));
  const strip = ({ external: _external, ...link }: LinkedPerson & { external: boolean }): LinkedPerson => link;
  return { ok: true, value: { people: ordered.map(strip), externals: ordered.filter((link) => link.external).map(strip) } };
}

/**
 * FR-024: the first external person the viewer may open and how many more. With none to name, `none` when the commitment
 * has no link the viewer may not read ("None recorded"), `hidden` when it has one. F-016's `hasHiddenLinks` answers that
 * yes or no for a commitment too (CR-F021-13); each question is written to the access log. It fails closed: a store that
 * cannot answer (outside simulated mode) gives `hidden`, so the page never says that no one is linked on a guess.
 */
async function madeToOf(reader: RegisterReader, id: string, externals: readonly LinkedPerson[]): Promise<ReadResult<MadeTo>> {
  if (externals.length > 0) return { ok: true, value: { state: "named", person: externals[0].person, more: externals.length - 1 } };
  const { store } = reader.request;
  if (store.hasHiddenLinks === undefined) return { ok: true, value: { state: "hidden" } };
  const asked = await withQuestionLogged(reader.request, {
    operation: "hasHiddenLinks", name: "hidden_links", storeTable: storeTableOf("commitment"), id,
    ask: () => store.hasHiddenLinks!(id, "commitment"),
  });
  if (asked.status === "failure") {
    return asked.error.category === "unavailable" ? { ok: true, value: { state: "hidden" } } : { ok: false, failure: asked };
  }
  return { ok: true, value: { state: asked.value.hidden ? "hidden" : "none" } };
}

/** The source interaction, only when the user may open it and it has not been removed. */
async function sourceOf(reader: RegisterReader, row: StoredRecord): Promise<ReadResult<SourceRef | null>> {
  if (typeof row.sourceInteraction !== "string") return { ok: true, value: null };
  const read = await reader.readOne("interaction", row.sourceInteraction, ["subject", "occurredAt", "state", "removal", "status"]);
  if (!read.ok) return read;
  const interaction = read.value;
  if (interaction === undefined || interaction.removal === "archived" || interaction.removal === "soft-deleted") return { ok: true, value: null };
  return { ok: true, value: { id: interaction.id, subject: String(interaction.subject ?? ""), occurredAt: String(interaction.occurredAt) } };
}

/**
 * A history row that closed the commitment holds a note (closing needs one, FR-008). This is read from the row's change, not
 * from its note, so the page still says a note is hidden when the store has left the note out of the row too.
 */
const closesCommitment = (row: StoredRecord) => row.field === "status" && (row.toValue === "done" || row.toValue === "cancelled");

/** Newest first. A closing note says what the description says, so it is hidden with it. */
function historyOf(rows: readonly StoredRecord[], userRef: (hubUserId: string) => HubUserRef, noteHidden: boolean): HistoryEntry[] {
  const shown = (field: string, value: unknown): string | null => {
    if (typeof value !== "string" || value === "") return null;
    if (field !== "owner") return value;
    const name = userRef(value).displayName;
    return name === UNNAMED_HUB_USER ? HIDDEN_NAME : name;
  };
  return [...rows]
    .sort((first, second) => String(second.actedOn).localeCompare(String(first.actedOn)) || first.id.localeCompare(second.id))
    .map((row): HistoryEntry => ({
      field: row.field as HistoryEntry["field"], fromValue: shown(String(row.field), row.fromValue), toValue: shown(String(row.field), row.toValue),
      closureNote: noteHidden ? null : textOrNull(row.closureNote), actedBy: userRef(String(row.actedBy)), actedOn: String(row.actedOn),
    }));
}

/** The users named in a related list: only those whose internal person record the viewer may open come back. */
const namedHubUsers = (rows: readonly StoredRecord[], userRef: (hubUserId: string) => HubUserRef): HubUserRef[] =>
  rows.flatMap((row) => (typeof row.hubUser === "string" ? [userRef(row.hubUser)] : []))
    .sort((first, second) => first.displayName.localeCompare(second.displayName) || first.id.localeCompare(second.id));

/** The whole page of a commitment the user has just been allowed to read (`row`, already masked by F-006). */
export async function commitmentViewOf(reader: RegisterReader, row: StoredRecord, today: string): Promise<ReadResult<CommitmentRecordView>> {
  const user = await reader.user();
  const children = await childRowsOf(reader, row.id);
  if (!children.ok) return children;
  const linked = await linkedPeopleOf(reader, children.value.links);
  if (!linked.ok) return linked;
  const madeTo = await madeToOf(reader, row.id, linked.value.externals);
  if (!madeTo.ok) return madeTo;
  const source = await sourceOf(reader, row);
  if (!source.ok) return source;
  const hubUserIds = [row.responsiblePerson, row.closedBy, ...children.value.history.map((entry) => entry.actedBy), ...children.value.history.flatMap((entry) => (entry.field === "owner" ? [entry.fromValue, entry.toValue] : []))]
    .filter((id): id is string => typeof id === "string");
  const consultedIds = children.value.consulted.flatMap((person) => (typeof person.hubUser === "string" ? [person.hubUser] : []));
  const informedIds = children.value.informed.flatMap((person) => (typeof person.hubUser === "string" ? [person.hubUser] : []));
  const names = await hubUserNamesOf(reader, [...new Set([...hubUserIds, ...consultedIds, ...informedIds])]);
  if (!names.ok) return names;

  const hides = hiddenFieldsOf(user, "commitment").includes("description");
  const history = historyOf(children.value.history, names.value, hides);
  const closureNote = hides ? null : textOrNull(row.closureNote);
  const facts = dueFactsOf(row);
  return {
    ok: true,
    value: {
      id: row.id, version: String(row.version), title: String(row.title ?? ""), madeBy: row.madeBy === "stakeholder" ? "stakeholder" : "client",
      description: textOrNull(row.description), dueDate: facts.dueDate, status: facts.status, dueState: dueState(facts, today), closureNote,
      closed: typeof row.closedBy === "string" && typeof row.closedOn === "string" ? { by: names.value(row.closedBy), on: row.closedOn } : null,
      owner: names.value(String(row.responsiblePerson)),
      consulted: namedHubUsers(children.value.consulted, names.value), informed: namedHubUsers(children.value.informed, names.value),
      people: linked.value.people, madeTo: madeTo.value, source: source.value, history,
      counts: { people: linked.value.people.length, history: history.length },
      sensitivity: row.sensitivity as Sensitivity, removal: removalOf(row),
      maskedFields: [
        ...(hides ? ["description" as const] : []),
        ...(hides && typeof row.closureNote === "string" && row.closureNote !== "" ? ["closureNote" as const] : []),
        ...(hides && children.value.history.some(closesCommitment) ? ["historyClosureNote" as const] : []),
      ],
      actions: actionsOf(user, row),
    },
  };
}
