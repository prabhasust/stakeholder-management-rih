// The words of the Policy watch screens (F-045 contracts/policy-watch-ui.md sections 2 and 3). Plain English; none holds the word
// that FS 9.6 forbids, and none repeats text a user typed.
import { POLICY_WATCH_TITLE } from "./policy-watch-title";
import type { WatchProblem } from "./policy-watch-write-door";

/** UI-F045-10, the banner of W1 when the latest read of the public sources did not finish; the date part is left out when no read has finished. */
export const READ_FAILED_WORDS = {
  lastRead: (date: string) => `The public sources were last read on ${date}.`,
  didNotFinish: "The latest read did not finish.",
};

export const WATCH_WORDS = {
  title: POLICY_WATCH_TITLE,
  empty: "No policy items or consultations yet.",
  emptyHint: "Items appear after the hub next reads the public sources.",
  noMatch: "No policy items or consultations match these filters.",
  clearFilters: "Clear filters",
  kindPolicyItem: "Policy item",
  kindConsultation: "Consultation",
  statusOpen: "Open",
  statusClosed: "Closed",
  noSuggestions: "No suggestions. You can link an issue or person by hand.",
  moreSuggestions: "More people or issues match than are shown here. You can link others by hand.",
  noLinks: "No linked issues or people yet.",
  noReceipts: "No submission recorded.",
  notFound: "We can't find that policy item or consultation. It may have been removed, or the address may be wrong.",
  backToList: "Back to Policy watch",
  // W2 suggestions and links, W3 and W4 dialogs.
  suggestedLinks: "Suggested links",
  linkedHeading: "Linked issues and people",
  linkByHand: "Link by hand",
  accept: "Accept",
  reject: "Reject",
  chooseRole: "Choose one role for this person.",
  roleLabel: "Role on this link",
  chooseRoleOption: "Choose a role",
  link: "Link",
  saving: "Saving",
  cancel: "Cancel",
  acceptHeading: "Link this person to the item",
  linkHeading: "Link a person or an issue by hand",
  linkAPerson: "A person",
  linkAnIssue: "An issue",
  chooseTarget: "Choose a person or an issue to link.",
  // W2 submission section and W4 receipt dialog (T080).
  submissionHeading: "Submission",
  recordReceipt: "Record a submission receipt",
  receiptHeading: "Record a submission receipt",
  receiptLabel: "Receipt number",
  receiptHelp: "Lodge the submission at the portal first, then enter the receipt number the portal gave you.",
  saveReceipt: "Save receipt",
  // W5.
  noLinkedItems: "No policy items or consultations linked.",
  moreLinkedItems: "More items are linked than are shown here.",
  linkedHeadingOnPage: "Policy watch",
} as const;

/** UI-F045-01 to UI-F045-08: the words for a change that did not happen. None repeats anything the user typed. */
export const WRITE_WORDS = {
  notQ4: "You can view this item but cannot change its links. Ask an S&E Lead or Data Steward.",
  notSuggested: "This is no longer a suggestion for this item. You can still link a record by hand.",
  linkTargetNotFound: "We could not find that record. Check the name and try again.",
  unavailable: "We could not save this just now. Nothing was changed. Try again in a minute.",
  conflict: "Someone changed this first. Nothing was changed. Open the item again to see the latest.",
  roleSide: "That role is not for this kind of person. Choose another role.",
  gone: "We can't find that policy item or consultation. It may have been removed. Go back to Policy watch to see the current list.",
} as const;

/** The words of a submission: always the word with an icon beside it, never colour alone (NFR-UX-04). */
export const SUBMISSION_WORDS = { received: "Submission: Received", under_review: "Submission: Under review", closed: "Submission: Closed" } as const;

/** UI-F045-11: the portal could not be read just now. The reason is in words, never the code the connector gave. */
export const RECEIPT_CHECK_FAILED_WORDS = {
  busy: "the portal is busy",
  slow: "the portal is slow to answer",
  unavailable: "the portal is not available",
  bad_reply: "the portal gave an answer we could not read",
} as const;
export const receiptCheckFailedWords = (kind: keyof typeof RECEIPT_CHECK_FAILED_WORDS | undefined): string =>
  `We could not check this submission just now (${RECEIPT_CHECK_FAILED_WORDS[kind ?? "unavailable"]}). Showing the last status we know.`;
/** A receipt that this request did not ask the portal about (a list past its cap, or a page that has just changed something). */
export const RECEIPT_NOT_CHECKED_WORDS = "This submission was not checked just now. Showing the last status we know.";

/** UI-F045-05 to UI-F045-07: the receipt dialog's refusals. None repeats the receipt number or anything the user typed. */
export const RECEIPT_WORDS = {
  wrongForm: "A receipt number starts with RCPT- and has 8 more capital letters or numbers, for example RCPT-1A2B3C4D. Check the receipt from the portal and try again.",
  notFound: "The portal has no submission with that receipt number. Check the number on your receipt email and try again.",
  notAConsultation: "Only a consultation can have a submission. Open a consultation to record a receipt.",
  otherConsultation: (title: string | undefined) => `That receipt is for ${title === undefined ? "another consultation" : `'${title}'`}. Record it on that consultation instead.`,
} as const;

/** UI-F045-02: who decided already, from the two facts the backend gives (a role name and the outcome). */
export const alreadyDecidedWords = (outcome: "accepted" | "rejected", role: string): string => `This suggestion was already ${outcome} by ${role}. Nothing else was changed.`;

/** The words for a failed change, chosen by the status, the field and the reason, never by the reply's free text. */
export function writeProblemWords(problem: WatchProblem): string {
  if (problem.status === 403) return WRITE_WORDS.notQ4;
  if (problem.status === 404) return WRITE_WORDS.gone;
  if (problem.status === 412) return WRITE_WORDS.conflict;
  if (problem.status === 400 && problem.field === "receiptId") return RECEIPT_WORDS.wrongForm;
  if (problem.status === 409 && problem.reason === "receipt_not_found") return RECEIPT_WORDS.notFound;
  if (problem.status === 409 && problem.reason === "receipt_other_consultation") return RECEIPT_WORDS.otherConsultation(problem.receiptConsultationTitle);
  if (problem.status === 409 && problem.reason === "not_a_consultation") return RECEIPT_WORDS.notAConsultation;
  if (problem.status === 400 && (problem.field === "person" || problem.field === "issue")) return WRITE_WORDS.linkTargetNotFound;
  if (problem.status === 400 && problem.field === "role") return WATCH_WORDS.chooseRole;
  if (problem.status === 409 && problem.reason === "already_decided") return alreadyDecidedWords(problem.decidedOutcome ?? "accepted", problem.decidedByRole ?? "another user");
  if (problem.status === 409 && problem.reason === "not_suggested") return WRITE_WORDS.notSuggested;
  if (problem.status === 409 && problem.reason === "role_side_mismatch") return WRITE_WORDS.roleSide;
  return WRITE_WORDS.unavailable;
}
