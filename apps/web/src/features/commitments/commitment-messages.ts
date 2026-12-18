// F-021 T016 (FR-034, NFR-UX-09; contracts/commitment-screens-ui.md UI-06): the commitment screens' words. A refusal is
// told apart by its problem kind, the field it names, the door that answered and what the screen sent; anything with no
// words of its own gets F-013's save message, so the hub speaks alike everywhere. No message shows a code.
import { problemMessage, type ProblemKind, type ProblemMessage } from "../../shared/records/problem-messages";

export type CommitmentWriteDoor =
  | "createCommitment" | "updateCommitment" | "changeCommitmentStatus" | "changeCommitmentOwner" | "changeConsultedAndInformed"
  | "addCommitmentPersonLink" | "endCommitmentPersonLink" | "removeCommitment" | "restoreCommitment" | "deleteCommitment";

/** What the screen knows about the change it sent, which the refusal alone does not say. */
export interface CommitmentSaveSituation {
  /** The empty field the refusal names (the screen also says it before sending). */
  empty?: boolean;
  /** The status the change was moving to: tells the closure note from the cancel reason. */
  toStatus?: "done" | "cancelled";
  /** The chosen role is of the other side from the chosen person: the side it should have been. */
  wrongSide?: "stakeholder" | "client";
  /** The chosen role is no longer in use. */
  retiredRole?: boolean;
}

export const COMMITMENT_WORDS = {
  ownerCannotOwn: "This person can't own this commitment. The owner must be able to open it and update commitments — an engager, an S&E lead or a data steward.",
  closureNoteRequired: "Add a closure note to say what was done.",
  cancelReasonRequired: "Add a reason for cancelling.",
  removed: "This commitment was removed, so it can't be changed. Restore it first.",
  recordNotFound: "We can't find that record. Choose another.",
  sourceNotOpenable: "That interaction can't be used as the source. Choose another or leave it empty.",
  alreadyChanged: "This commitment has already changed. Reload the page.",
  neverDeleted: "Commitments can't be deleted. An S&E lead can soft delete one, or a data steward can archive it.",
  retiredRole: "That role is no longer in use. Choose another.",
  mayNotBeComplete: "This may not show every matching commitment. Add a filter to narrow it.",
} as const;

/** The name the screen shows for a field, as the form labels it. */
const FIELD_LABELS: Record<string, string> = {
  title: "title", description: "description", dueDate: "due date", status: "status", madeBy: "made by",
  owner: "owner", consulted: "consulted", informed: "informed", closureNote: "closure note",
};
const labelOf = (field: string) => FIELD_LABELS[field] ?? field;

export const requiredWords = (field: string) => `Enter a ${labelOf(field)}.`;
export const tooLongWords = (field: string, most: number) => `The ${labelOf(field)} can be up to ${most.toLocaleString("en-AU")} characters. Shorten it.`;

const COLUMN_WORDS = { overdue: "Overdue", open: "Open", "in-progress": "In progress", done: "Done" } as const;

/** What a change did (M-23). */
export type CommitmentSuccess =
  | { outcome: "closed" } | { outcome: "cancelled" } | { outcome: "reopened" } | { outcome: "restored" }
  | { outcome: "moved"; column: keyof typeof COLUMN_WORDS };

export function commitmentSuccessWords(success: CommitmentSuccess): string {
  switch (success.outcome) {
    case "closed": return "Marked as Done.";
    case "cancelled": return "Cancelled.";
    case "reopened": return "Reopened.";
    case "restored": return "Restored.";
    case "moved": return `Moved to ${COLUMN_WORDS[success.column]}.`;
  }
}

const ACTION_WORDS: Record<CommitmentWriteDoor, string> = {
  createCommitment: "create", updateCommitment: "change", changeCommitmentStatus: "change the status of",
  changeCommitmentOwner: "change the owner of", changeConsultedAndInformed: "change who is consulted or informed on",
  addCommitmentPersonLink: "add a person to", endCommitmentPersonLink: "remove a person from",
  removeCommitment: "remove", restoreCommitment: "restore", deleteCommitment: "delete",
};

/** The words for a refusal that names a field, or undefined when the field has none of its own. */
function fieldMessage(door: CommitmentWriteDoor, field: string, situation: CommitmentSaveSituation): string | undefined {
  switch (field) {
    case "owner": return COMMITMENT_WORDS.ownerCannotOwn;
    case "consulted":
    case "informed":
      return `One of the people in ${field} can't be named. Only hub users who can open this commitment can be consulted or informed.`;
    case "closureNote": return situation.toStatus === "cancelled" ? COMMITMENT_WORDS.cancelReasonRequired : COMMITMENT_WORDS.closureNoteRequired;
    case "state": return door === "removeCommitment" || door === "restoreCommitment" ? COMMITMENT_WORDS.alreadyChanged : COMMITMENT_WORDS.removed;
    case "people":
      if (situation.retiredRole === true) return COMMITMENT_WORDS.retiredRole;
      if (situation.wrongSide !== undefined) return `That role doesn't fit this person. Choose a ${situation.wrongSide} role.`;
      return COMMITMENT_WORDS.recordNotFound;
    case "sourceInteraction": return COMMITMENT_WORDS.sourceNotOpenable;
    case "dueDate": return situation.empty === true ? requiredWords(field) : `Enter the ${labelOf(field)} as a date, for example 27 Nov 2026.`;
    case "title": return requiredWords(field);
    case "status":
    case "madeBy":
      return `Choose a ${labelOf(field)} from the list.`;
    default: return undefined;
  }
}

export function commitmentSaveMessage(
  problem: { kind: ProblemKind; field?: string }, door: CommitmentWriteDoor, situation: CommitmentSaveSituation = {},
): ProblemMessage {
  const { kind, field } = problem;
  if (kind === "not_allowed") {
    if (door === "deleteCommitment") return { lines: [COMMITMENT_WORDS.neverDeleted] };
    return { lines: [`You can't ${ACTION_WORDS[door]} this commitment. Nothing was changed.`] };
  }
  if (kind === "not_found") return { ...problemMessage(kind, "save"), action: "reload" };
  const words = kind === "bad_request" && field !== undefined ? fieldMessage(door, field, situation) : undefined;
  return words === undefined ? problemMessage(kind, "save") : { lines: [words] };
}
