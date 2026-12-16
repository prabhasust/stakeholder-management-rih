// F-022 (FR-025, FR-033, UI-05; T-WORDS-01): the one list of words the issue screens and the message library say.
// Plain words: what happened, then what to do next. The word "scope" is never used. A refusal is chosen by the reason the
// backend names (contract `Refused`), never by the title text. A problem with no words of its own here gets F-013's save
// message (`problemMessage`), so the hub speaks alike everywhere.
import { problemMessage, type ProblemKind, type ProblemMessage } from "../../shared/records/problem-messages";

/** The reasons of a refused change and the words for each (UI-05). */
export const REFUSAL_WORDS: Record<string, string> = {
  change_in_progress: "This position has a change in progress. Ask the position owner.",
  new_version_needed: "Start a new version of this position and choose the issue there.",
  own_draft: "You helped write this version, so you can't approve it. Ask the position owner to name another approver.",
  not_named_approver: "Only the approver named on this position can approve or return it.",
  approver_not_eligible: "The named approver can't approve this position. Name another approver, then submit again.",
  approver_is_self: "You can't name yourself as the approver. Choose someone else.",
  approver_still_eligible: "The named approver can still decide this version, so only they can return it.",
  content_changed: "This version changed after it was submitted. Nothing was approved. Open it again to see the latest.",
  stale_submission: "This version changed after it was submitted. Nothing was approved. Open it again to see the latest.",
  version_open: "There is already a version in progress. Finish or discard it first.",
  version_in_review: "This version is waiting for approval, so it can't be changed or discarded.",
  version_locked: "This version is locked. To change the wording, start a new version.",
  not_retirable: "Only a position with an approved version and no change in progress can be retired.",
  retired: "This position is retired. It can't have new versions.",
  role_side_mismatch: "That role is not for this kind of person. Choose another role.",
};

export const LIBRARY_WORDS = {
  discardOffer: "This change in progress can be set aside.",
  returnedNoLongerVisible: "You returned this version. You can no longer see this position.",
  addComment: "Add a comment so the authors know what to change.",
  chooseRole: "Choose the role this person plays.",
  conflict: "Someone changed this first. Nothing was changed.",
  /** A refusal whose reason this list does not know: nothing was changed. */
  refusedGeneral: "The hub could not make this change. Nothing was changed.",
} as const;

/**
 * The words on the approval screens that are not refusals (UI-04): the buttons, the dialogs' headings and what each asks for.
 * A confirm button never starts with the page button's words, so a button is found by its words alone.
 */
export const APPROVAL_WORDS = {
  newVersion: "New version",
  edit: "Edit draft",
  saveDraft: "Save draft",
  submit: "Submit",
  approve: "Approve",
  approveConfirm: "Approve this version",
  approveHeading: "Approve this version?",
  approveHint: "Approving makes this wording the approved wording to use. It is then locked.",
  return: "Return",
  returnConfirm: "Send back with comment",
  returnHeading: "Return this version to its authors",
  returnToDraft: "Return to draft",
  returnToDraftConfirm: "Return to draft with reason",
  returnToDraftHeading: "Return this version to draft",
  addReason: "Add a reason so the authors know why it was returned to draft.",
  discard: "Discard draft",
  discardConfirm: "Discard this draft",
  discardHeading: "Discard this draft?",
  discardHint: "The draft is set aside and can't be brought back.",
  cancel: "Cancel",
  wordingRequired: "Enter the wording.",
  titleRequired: "Enter a title.",
  typeRequired: "Choose a type.",
  working: "Saving",
} as const;

export const STATE_OF_PLAY_HINT = "Where the issue stands, not views about a person.";

/** Words of the issue screens that are not refusals. */
export const ISSUE_WORDS = {
  emptyList: "No issues match. Clear the filters to see all issues you can open.",
  noApprovedVersion: "No approved version yet",
  proposed: "Proposed, not approved",
  closed: "Closed",
  open: "Open",
} as const;

export const NOT_LINKED_WORDS = {
  mayRetry: "The issue was saved, but these people were not linked. Try again.",
  mayNot: "The issue was saved, but these people were not linked. Ask someone who can change this issue to link them.",
} as const;

/** The message after a create that could not link every person; the user may retry only when they may update the issue. */
export const notLinkedWords = (mayUpdate: boolean): string => (mayUpdate ? NOT_LINKED_WORDS.mayRetry : NOT_LINKED_WORDS.mayNot);

/** "<Field> can't be found. Choose another." (F-014's message, reused). */
export const linkTargetNotFoundWords = (field: string): string => `${field} can't be found. Choose another.`;

/** A problem as a library screen receives it from its door. */
export interface LibraryProblem {
  kind: ProblemKind | "refused";
  field?: string;
  reason?: string;
  /** Only ever true with the reason `change_in_progress`: the user may set the hidden Draft aside. */
  discardPossible?: boolean;
}

/** The words for a problem, and the action (Reload, Try again) the screen offers beside them. */
export function libraryProblemMessage(problem: LibraryProblem): ProblemMessage {
  if (problem.kind === "refused") {
    const words = problem.reason === undefined ? undefined : REFUSAL_WORDS[problem.reason];
    if (words === undefined) return { lines: [LIBRARY_WORDS.refusedGeneral] };
    // A blocked change says exactly one thing, plus the offer to set the change aside when the reply allows it.
    return { lines: problem.reason === "change_in_progress" && problem.discardPossible === true ? [words, LIBRARY_WORDS.discardOffer] : [words] };
  }
  if (problem.kind === "conflict") return { lines: [LIBRARY_WORDS.conflict], action: "reload" };
  if (problem.kind === "bad_request" && problem.field === "role") return { lines: [LIBRARY_WORDS.chooseRole] };
  if (problem.kind === "bad_request" && problem.field === "comment") return { lines: [LIBRARY_WORDS.addComment] };
  return problemMessage(problem.kind, "save");
}
