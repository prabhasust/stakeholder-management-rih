// F-020 T052 (FR-019, FR-020, FR-021; plan "Confirm rules" AC-03, AC-04 and AC-07): what a draft commitment's outcome means, and
// whether the commitment the person sent may be made. A draft is never a record until confirm. The person accepts it as drafted,
// or edits it (the pack's drafts propose no owner and the soft one no date, so they can only be edited), or rejects it.
//   - `accepted` means the commitment sent is the draft: every part equal, and the draft complete (AC-03)
//   - `edited` means the commitment sent is not the draft (AC-04)
//   - a commitment that is accepted or edited must be complete, its owner must pass F-021's owner rule, and the user must be
//     allowed to create it (AC-07). Refusing here saves nothing; the same rules run again when phase 2 creates it (DEC-F020-06)
// An owner is a hub user, as F-021's is. The draft names the person record; that person's paired hub user is read as the user.
import { decideAction, type UserAccess } from "../../../../../packages/access-model";
import { mayOwnRecord } from "../../access/may-own";
import { factsOf } from "../../access/record-facts";
import { COMMITMENT_INCOMPLETE, COMMITMENTS_NOT_ALLOWED, OWNER_CANNOT_OWN } from "../../api/capture-refusals";
import type { RegisterDoorOutcome } from "../../api/register-door-call";
import { refusedAndLogged, unavailable } from "../../api/register-write-doors";
import { SRIH_AI_COMMITMENT_NAMESPACE, uuidVersion5 } from "../../assistant/document-log-id";
import { isRealDate } from "../../commitments/commitment-write-input";
import { accessOfNamedUser } from "../../register/owners";
import type { RegisterReader } from "../../register/register-reads";
import type { ReadResult } from "../../register/visible-organisation";
import type { CommitmentEntry } from "./ai-part-request";
import type { ViewValue } from "./ai-suggestion-log";
import type { PendingCommitment } from "./proposal-types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOST_TITLE = 200;

/** A commitment with every part F-021 needs. */
export type CompleteEntry = Required<CommitmentEntry> & Pick<PendingCommitment, "madeBy" | "status">;

export function isComplete(entry: CommitmentEntry): entry is CompleteEntry {
  const { title, madeBy, owner, dueDate, status } = entry;
  return title !== undefined && title.trim() !== "" && title.length <= MOST_TITLE
    && (madeBy === "client" || madeBy === "stakeholder")
    && owner !== undefined && UUID.test(owner)
    && dueDate !== undefined && isRealDate(dueDate)
    && (status === "open" || status === "in-progress");
}

/** The hub user of each draft's proposed owner, by the draft's value id. A draft with no owner has no entry. */
export type DraftOwners = ReadonlyMap<string, string>;

/** Reads, as the user, the hub user each proposed owner is paired with. A person the user cannot open gives none. */
export async function draftOwnersOf(reader: RegisterReader, values: readonly ViewValue[]): Promise<ReadResult<DraftOwners>> {
  const owners = new Map<string, string>();
  for (const value of values.filter((candidate) => candidate.field === "deadlines")) {
    const owner = value.shown.owner as { personId: string } | null;
    if (owner === null) continue;
    const person = await reader.readOne("person", owner.personId, ["hubUser"]);
    if (!person.ok) return person;
    if (typeof person.value?.hubUser === "string") owners.set(value.id, person.value.hubUser.toLowerCase());
  }
  return { ok: true, value: owners };
}

/** Whether the commitment sent carries every part of the draft as shown. A part the draft lacks is a part the entry lacks. */
function equalsDraft(entry: CommitmentEntry, shown: Record<string, unknown>, draftOwner: string | undefined): boolean {
  return entry.title === shown.title && entry.madeBy === shown.madeBy && entry.status === shown.status
    && entry.dueDate === (shown.dueDate ?? undefined) && entry.owner === draftOwner;
}

/** AC-03: the commitment sent is the draft, and the draft is one that can be made as it is. */
export const acceptedAsDrafted = (entry: CommitmentEntry | undefined, shown: Record<string, unknown>, draftOwner: string | undefined): boolean =>
  entry !== undefined && isComplete(entry) && equalsDraft(entry, shown, draftOwner);

/** AC-04: a commitment is sent, and it is not the draft. */
export const editedFromDraft = (entry: CommitmentEntry | undefined, shown: Record<string, unknown>, draftOwner: string | undefined): boolean =>
  entry !== undefined && !equalsDraft(entry, shown, draftOwner);

/** The commitment's id: the same item and draft always give the same one, so a retry never makes a second (ADR-F020-04). */
export const commitmentIdOf = (itemId: string, row: string): string => uuidVersion5(SRIH_AI_COMMITMENT_NAMESPACE, `${itemId}:${row}`);

/** The team and level of the interaction, which the commitment takes (F-021 asks for them; the person chose them for the interaction). */
export interface ProposedAccess {
  scope: string;
  sensitivity: string;
}

export interface CommitmentContext {
  reader: RegisterReader;
  /** What F-009 last saw of each hub user's groups: how an owner's own access is worked out. */
  groupsOfNamedUser?: (hubUserId: string) => readonly string[] | undefined;
  /** The log operation the refusals are recorded under. */
  operation: string;
}

/**
 * AC-07 for each commitment sent: complete, an owner who may own it, a user who may create it. The first problem is the answer.
 * A refusal of the create decision is logged, as F-006 logs every refusal.
 */
export async function commitmentProblem(
  context: CommitmentContext, entries: readonly CommitmentEntry[], access: ProposedAccess,
): Promise<RegisterDoorOutcome | undefined> {
  const { reader, groupsOfNamedUser, operation } = context;
  const user = await reader.user();
  for (const entry of entries) {
    if (!isComplete(entry)) return COMMITMENT_INCOMPLETE;
    const facts = factsOf("commitment", { ...access, responsiblePerson: entry.owner });
    if (groupsOfNamedUser === undefined) return unavailable;
    const named: UserAccess = entry.owner === user.hubUserId ? user : accessOfNamedUser(groupsOfNamedUser, reader.request.settings, entry.owner);
    if (!mayOwnRecord(named, facts)) return OWNER_CANNOT_OWN;
    const decision = decideAction(user, "create", facts);
    if (!decision.allowed) return notAllowedAndLogged(reader, operation, decision);
  }
  return undefined;
}

type Decision = ReturnType<typeof decideAction>;

/** The 403 for a user who may not create the commitment, logged; or the 503 when the log itself cannot be written. */
export async function notAllowedAndLogged(reader: RegisterReader, operation: string, decision: Decision): Promise<RegisterDoorOutcome> {
  const logged = await refusedAndLogged(reader, operation, "create", "commitment", decision);
  return logged.kind === "problem" && logged.problem.kind === "log_unavailable" ? logged : COMMITMENTS_NOT_ALLOWED;
}

/** The commitments phase 2 will make, each with its fixed id. */
export function pendingCommitmentsOf(itemId: string, entries: readonly CompleteEntry[]): PendingCommitment[] {
  return entries.map(({ valueId, title, madeBy, owner, dueDate, status }) => ({
    row: valueId, commitment: commitmentIdOf(itemId, valueId), title, madeBy, owner, dueDate, status,
  }));
}
