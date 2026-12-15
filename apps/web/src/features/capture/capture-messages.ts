// Every sentence the capture screens show, in the words of contracts/capture-screens-ui.md and, for refusals, of the
// door contract's `x-srih-reasons`. A reason the screen knows is shown in these words; anything else falls back to the
// hub's general save and read messages (F-013).
import type { ProblemKind } from "../../shared/records/problem-messages";

export const PROFILE_WORDS = {
  cardTitle: "Calendar matching",
  switchLabel: "Calendar matching",
  notice: "Calendar matching reads your own calendar's meetings: the subject, times, and attendees' names and work emails. "
    + "It offers meetings with known stakeholders in your capture inbox after they end. Private meetings are never read. "
    + "You can turn it off at any time.",
  notSwitchedOn: "Calendar matching is not switched on yet. Your calendar is not being matched.",
  onSince: (when: string) => `On since ${when}`,
  loadFailed: "The hub could not read your calendar matching setting.",
} as const;

/** "Your capture rate" on the profile page (FR-027). */
export const RATE_WORDS = {
  cardTitle: "Your capture rate",
  explain: "Of the meetings calendar matching found for you, how many you confirmed. These figures are only about you.",
  from: "From",
  to: "To",
  matched: "Matched",
  confirmed: "Confirmed",
  rate: "Capture rate",
  none: "No matched meetings in this period.",
  tooLong: "Choose a period of at most one year.",
  backwards: "The first date must not be after the last.",
  loadFailed: "The hub could not read your capture rate.",
} as const;

export const INBOX_WORDS = {
  loading: "Loading your capture inbox…",
  // There is no Outlook add-in yet (DEC-F018-13 open), so the empty inbox does not mention it.
  emptyWithMatching: "Nothing to confirm. Add notes, or wait for calendar matching.",
  emptyWithoutMatching: "Nothing to confirm. Add notes to start.",
  loadFailed: "The hub could not read your capture inbox.",
  importOneNote: "Import from OneNote",
  listName: "Items to confirm",
  /** The small word over the list panel title, as on Home's blocks. */
  listArea: "Capture",
  /** The count in the list panel band: "19 items", or "25+ items" while more can be shown. */
  countWords: (shown: number, more: boolean) => `${shown}${more ? "+" : ""} ${shown === 1 && !more ? "item" : "items"}`,
  more: "Show more",
  back: "Back to the capture inbox",
  chooseOne: "Choose an item to review it.",
  headerLink: "Capture inbox",
  homeCount: (count: string) => `${count} ${count === "1" ? "item" : "items"} to confirm`,
  openInbox: "Open capture inbox",
  saveAnEmail: "Save an email from Outlook",
  saveAnEmailOff: "Saving from Outlook is not switched on yet.",
} as const;

export const NOTES_WORDS = {
  title: "Add notes",
  fieldLabel: "Notes",
  add: "Add to capture inbox",
  count: (typed: string, most: string) => `${typed} of ${most}`,
  tooLong: "Notes can be up to 4,000 characters.",
} as const;

export const SOURCE_WORDS = {
  email: "Original email",
  "calendar-event": "Original meeting",
  note: "Your notes",
  // F-033 added OneNote pages as a capture source; the link under an AI summary names it like the others.
  "onenote-page": "Original OneNote page",
} as const;

export const MARK_WORDS: Record<string, string> = {
  automatic_reply: "Automatic reply",
  no_known_stakeholder: "No known stakeholder",
  meeting_cancelled: "Meeting cancelled",
};

/** Why a file of an email cannot be stored (FR-022). */
export const NOT_SAVED_REASONS: Record<string, string> = {
  attached_item: "an attached message or meeting",
  link: "a link to a file kept elsewhere",
  too_large: "the file is too large",
};

export const REVIEW_WORDS = {
  /** The section titles of the record form (owner, 15 Dec 2026). */
  sectionDetails: "Details",
  sectionDiscussed: "What was discussed",
  sectionAccess: "Who can see it",
  notSaved: "Not saved",
  sourceLinked: "Source remains linked to the saved record",
  sourceChip: "Source",
  openInOutlook: "Open in Outlook",
  loadingSource: "Opening the original…",
  sourceUnavailable: "The original can't be opened right now. Try again later. You can still review and confirm.",
  sourceGone: "The email is no longer in your mailbox, so this item cannot be confirmed. You can dismiss it.",
  matchingOff: "Calendar matching is off, so the original meeting is not opened. You can still review and confirm.",
  matchingNotSwitchedOn: "Calendar matching is not switched on yet, so the original meeting is not opened. You can still review and confirm.",
  notesHidden: "Notes hidden",
  notesAreInTheForm: "Your notes are in the Notes box of the record, where you can change them.",
  noteMasked: "Your role cannot see these notes, so this item can only be dismissed.",
  formTitle: "Review record",
  peopleTitle: "People and role context",
  addSomeone: "Add someone",
  addPerson: "Add person",
  notKnown: "Not a known stakeholder",
  peopleNotListed: (count: number) => `${count} more people are not listed. Add them with Add someone.`,
  filesNotListed: (count: number) => `${count} more files are not listed yet. Open the original to choose them.`,
  attachmentsTitle: "Attachments to keep",
  whoCanSee: "Who can see this",
  roleNeeded: (names: readonly string[]) => `Each person needs a role before you can confirm. Add the missing roles. Missing: ${names.join(", ")}.`,
  nothingSaved: "Nothing is saved until you confirm",
  reviewSource: "Review source",
  discard: "Discard",
  discardQuestion: "Discard this item? Nothing from it will be kept.",
  confirm: "Confirm and save",
  confirmed: "Saved as an interaction.",
  openInteraction: "Open the interaction",
  closed: "This item is no longer waiting. Open your capture inbox again.",
  loading: "Loading this item…",
  loadFailed: "The hub could not open this item.",
  steps: ["Source", "Review", "Save"],
  sender: "From",
  recipients: "To",
  organiser: "Organiser",
  attendees: "Attendees",
  time: "Time",
  notSavedBecause: (reason: string) => `Not saved: ${reason}`,
  emailSubtitle: (sender: string | undefined, day: string) => (sender === undefined ? `Email · ${day}` : `Email from ${sender} · ${day}`),
  meetingSubtitle: (when: string) => `Meeting · ${when}`,
  noteSubtitle: (day: string) => `Notes added ${day}`,
  recordedClosed: (owner: string) => `Already recorded. ${owner} saved this as an interaction.`,
  recordedNeedsOwner: (owner: string) => `Already recorded by ${owner}. Ask them to add you. You can dismiss this item.`,
  unnamedOwner: "Another user",
} as const;

/** The "Documents" section of an interaction's page (FR-024). A state with no words is not shown. */
export const DOCUMENT_WORDS = {
  title: "Documents",
  loadFailed: "The hub could not read the documents of this interaction.",
  states: {
    waiting: "Not stored yet. It will be stored while you are signed in.",
    label_not_applied: "Stored, label not applied",
    email_gone: "Could not be stored: the email has left your mailbox",
    retries_used_up: "Could not be stored",
  } as Record<string, string | undefined>,
  moreWaiting: (count: number) => `${count} more files: Not stored yet.`,
  moreFailed: (count: number) => `${count} more files could not be stored.`,
} as const;

/** The refusals of "Add notes", confirm and dismiss, by the reason the problem's `field` names. */
const REFUSALS: Record<string, string> = {
  notes_not_allowed: "Your role cannot add notes.",
  notes_too_long: NOTES_WORDS.tooLong,
  item_closed: REVIEW_WORDS.closed,
  already_recorded: "This is already recorded as an interaction. Open the item again to see it.",
  source_gone: REVIEW_WORDS.sourceGone,
  note_masked: REVIEW_WORDS.noteMasked,
  source_unavailable: "The original can't be opened right now. Try again later.",
  confirm_rule_role_missing: "Each person needs a role before you can confirm. Add the missing roles.",
};

/**
 * A confirm that failed because something the hub needs was down (plan "Performance and reliability"): the user has
 * just pressed save, so the words say that nothing was saved. Undefined for every other refusal.
 */
export function confirmDownWords(kind: ProblemKind, field: string | undefined): string | undefined {
  if (field === "source_unavailable") return "The hub could not check the email. Nothing was saved. Try again.";
  if (kind === "unavailable" && field === undefined) return "The hub could not save this. Nothing was saved. Try again.";
  return undefined;
}

/** 412: the item changed since it was read. The review reads it again and keeps what the user typed. */
export const ITEM_CHANGED = "This item changed. What you entered is kept. Check it and confirm again.";

/**
 * The capture words of a refusal, or undefined when the screen has none of its own. `detail` is the backend's sentence,
 * shown only for the reasons the contract gives one for.
 */
export function refusalWords(kind: ProblemKind, field: string | undefined, detail: string | undefined): string | undefined {
  if (field === undefined) return undefined;
  if (REFUSALS[field] !== undefined) return REFUSALS[field];
  // F-020: a refusal of the AI part (values waiting, a value that changed). The hub's sentence names only values the person was shown.
  if (field === "ai") return detail;
  const saysItself = field === "people" || field === "attachments" || field.startsWith("confirm_rule_");
  return kind === "bad_request" && saysItself ? detail : undefined;
}
