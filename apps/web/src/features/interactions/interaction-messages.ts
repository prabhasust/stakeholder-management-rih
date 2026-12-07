// The words of the interaction feature's screens (F-016 contracts/interaction-screens-ui.md UI-07; FR-006, FR-028,
// NFR-UX-09, NFR-UX-10). No message holds a code, a status number or the word "scope".
//
// The timeline block itself lives in shared code and may not import a feature, so it holds the same four words
// (apps/web/src/shared/timeline/Timeline.tsx). tests/unit/interaction-messages.test.tsx fails if the two drift apart.
import { problemMessage, type ProblemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { MAX_SUBJECT_LENGTH } from "./interaction-client";
import { REMOVAL_LIST_TITLES } from "./removal-titles";

/** M-01 to M-04: what a timeline says while loading, when busy, when empty and when its roll-up is partial. */
export const TIMELINE_MESSAGES = {
  loading: "Loading the history…", // M-01
  busy: "The hub is busy right now and can't show this history. Try again in a minute.", // M-02
  empty: "No interactions yet.", // M-03
  emptyAction: "Log one", // M-03
  rollUpIncomplete: "This history covers the first 300 people in this organisation and its units.", // M-04
} as const;

/** The words of the interaction form and page (UI-02, UI-07 M-08, M-09, M-14 to M-17). Proposal wording, about Year 8. */
export const FORM_WORDS = {
  /** BRU-14, shown beside Notes and Stakeholder views. */
  reminder: "Keep this professional and factual. Write only what you would be happy for the person to read.",
  notAllowed: "You can't log or change interactions with your role. Ask your team lead if you need to.", // M-08
  conflict: "Someone changed this interaction first. Nothing was changed. Reload to see their change.", // M-09
  sourceNotOpenable: "You can't open that source right now, so it can't be added. Check the link or choose another.", // M-15
  couldNotSave: "The hub could not save this change. Nothing was changed. Try again.", // M-16
  couldNotConfirm: "The hub could not confirm the change. Open the interaction again to check.", // M-16
  logUnavailable: "The hub could not record this change. Nothing was changed. Try again later.", // M-17
  /** UI-03: beside the Confirm button of a draft. */
  confirmRule: "To confirm, every person needs a role, and there must be at least one person from the client and one from the stakeholder side, unless the type is internal only.",
  /** A confirm refused for the people with no rule named, for example by a value on the list. */
  confirmRefused: "This can't be confirmed yet. Check that every person has a role, with at least one person from the client and one from the stakeholder side.",
  typesFailed: "The types could not be listed right now.",
  typesLoading: "Loading the types…",
  /** A new interaction also needs the user's teams, which come with the types. */
  newChoicesLoading: "Loading your teams and types…",
  newChoicesFailed: "The types and your teams could not be listed right now.",
  cannotLog: "You can't log an interaction. Ask your team lead if you need to.",
  teamFirst: "Choose a team first",
  rolesLoading: "Loading the roles…",
  rolesFailed: "The roles could not be listed right now.",
  topicsLoading: "Loading the topics…",
  topicsFailed: "The topics could not be listed right now.",
  preLinkLoading: "Adding the person you came from. You can save once they are added.",
  preLinkFailed: "The person you came from could not be added. Try again, or search for them below.",
  /** The edit form could not read the interaction. */
  openFailed: "The hub could not open this interaction right now. Try again.",
  subjectTooLong: (limit: number) => `Subject is too long. Use ${limit} characters or fewer.`,
  /** The door names the field and not the reason, so these say what to check and never that it is missing. */
  subjectRefused: `Check the subject. Use ${MAX_SUBJECT_LENGTH} characters or fewer.`,
  dateRefused: "Check the date and time. The hub can't use that one.",
  /** A 400 about something with no box to mark. */
  requestRefused: "Something in this change could not be used. Check what you typed and try again.",
  /** A save refused by the form itself: no person is left out without the user saying so. */
  roleNeeded: (names: readonly string[]) => `Every person needs a role. Choose a role or remove: ${names.join(", ")}.`,
  noRoleYet: "No role yet",
  hidden: "Hidden",
  noText: "Nothing recorded.",
} as const;

/**
 * UI-07 M-05 to M-07: which confirm rule is not met. The backend sends one of these as the problem's `detail`
 * (CR-F016-07); tests/unit/interaction-messages.test.tsx fails if the two lists drift apart.
 */
export const CONFIRM_RULE_WORDS: readonly string[] = [
  "Each person needs a role before you can confirm. Add the missing roles.",
  "Add at least one person from your organisation before you confirm.",
  "Add at least one stakeholder before you confirm, or choose a type for internal meetings.",
];

/**
 * The other two reasons the doors give for refusing a change about the people. Neither names or counts anyone.
 */
export const PEOPLE_REFUSAL_WORDS: readonly string[] = [
  "This interaction includes people you cannot see. Ask the record owner to make this change.",
  "That is too many changes to the people at once. Save some of them first, then make the rest.",
];

/** The reason a refusal gives, if it is one the screen knows, or undefined: any other `detail` is never put on screen. */
export function knownRefusalOf(detail: string | undefined): string | undefined {
  return [...CONFIRM_RULE_WORDS, ...PEOPLE_REFUSAL_WORDS].find((words) => words === detail);
}

/** A held value as the reload words quote it. */
const quoted = (value: string) => (value === "" ? "empty" : `“${value}”`);

/** The sentences the edit form can say after "Reload". */
export interface ReloadWords {
  changed: (labels: readonly string[]) => string;
  nothingHere: string;
  bothChanged: (label: string, theirs: string) => string;
  sourceReplaced: string;
  kept: string;
}

/** What the edit form says after "Reload" from a conflict: what someone else changed while the user was typing (FR-017). */
export const RELOAD_WORDS: ReloadWords = {
  changed: (labels: readonly string[]) => `Changed while you were typing: ${labels.join(", ")}.`,
  nothingHere: "Nothing on this form was changed by them.",
  bothChanged: (label: string, theirs: string) => `You both changed ${label}. Theirs is ${quoted(theirs)}. Saving puts yours in its place.`,
  sourceReplaced: "You changed Source. Saving replaces the source this interaction holds now.",
  kept: "What you typed is still here. Check it, then save.",
};

/**
 * The same after a save whose outcome the hub could not confirm. What is different may be the user's own save, so
 * these words never say who made the change.
 */
export const UNKNOWN_OUTCOME_RELOAD_WORDS: ReloadWords = {
  ...RELOAD_WORDS,
  changed: (labels: readonly string[]) => `Different since you opened this form: ${labels.join(", ")}.`,
  nothingHere: "Nothing on this form is different.",
  bothChanged: (label: string, held: string) => `${label} is now ${quoted(held)}. Saving puts yours in its place.`,
};

/** UI-07 M-10 to M-13: what "View source" says when the original is not shown. Proposal wording, about Year 8. */
export const SOURCE_WORDS = {
  notYours: (ownerName: string) => `You can't open the original. ${ownerName} can.`, // M-10
  gone: "The original is no longer available.", // M-11
  unavailable: "The original can't be opened right now. Try again later.", // M-12
  documentNotOpenable: (ownerName: string) => `You can't open the original. It may have been removed, or you may not have access. Ask ${ownerName}.`, // M-13
  noSource: "This interaction has no source.",
  loading: "Opening the source…",
} as const;

/**
 * UI-04, UI-05, UI-07 M-18 and M-19: removing and restoring. The role word names who holds the right of each kind (FS 2.2);
 * the screens use it to say who can do it, and never to decide what is shown (the door's hints decide that).
 */
export const REMOVAL_WORDS = {
  roleWordOf: { "soft-deleted": "S&E lead", archived: "data steward" },
  buttonOf: { "soft-deleted": "Soft delete", archived: "Archive" },
  listTitleOf: REMOVAL_LIST_TITLES,
  confirm: (roleWord: string) => `This takes the interaction out of every list and timeline. It is kept, and a ${roleWord} can restore it.`, // UI-04
  cancel: "Cancel",
  restore: "Restore",
  notAllowed: (roleWord: string) => `Only a ${roleWord} can do this.`, // M-18
  nothingToRestore: "Nothing to restore.", // M-19
  notAllShown: "Not all removed interactions are shown.",
  loading: "Loading…",
} as const;

/** The words of the form's source choice (UI-02, FR-024). */
export const SOURCE_FORM_WORDS = {
  legend: "Source",
  kindLabel: "Source type",
  none: "No source",
  email: "Email",
  document: "Document",
  calendarKept: "Calendar event (kept as it is)",
  emailLabel: "Email link or id",
  emailHint: "Paste the link to the email in Outlook on the web, or its id. Only an email in your own mailbox can be added.",
  documentLabel: "Document",
  documentPlaceholder: "Choose a document",
  documentLinkLabel: "Or paste the document's link",
  documentsLoading: "Finding the documents you may open…",
  documentsFailed: "The documents could not be listed right now. Paste the document's link instead, or try again later.",
  documentsMore: "Only the newest documents are listed. Paste the document's link if yours is not here.",
  needed: "Choose the source or paste its link, or choose No source.",
  kept: "This interaction already has a source. Choose another to replace it, or No source to take it away.",
} as const;

/** The form's names for the fields a refusal can name, in the words a person says ("type", not "interactionType"). */
const FIELD_NAMES: Record<string, string> = {
  type: "type", occurredAt: "date and time", subject: "subject", people: "person and a role", topics: "topic",
  scope: "team", sensitivity: "sensitivity", fields: "text", source: "source",
};

/** "{Field} is needed." (M-14): beside a field that is empty. */
export const neededWords = (label: string) => `${label} is needed.`;

/**
 * What a 400 that names a field says beside that field (M-14, M-15). The door gives the field and never the reason, so a
 * value that is unknown and one that is retired are told alike: choose one from the list.
 */
export function fieldProblemWords(field: string): string {
  if (field === "source") return FORM_WORDS.sourceNotOpenable;
  if (field === "subject") return FORM_WORDS.subjectRefused;
  if (field === "occurredAt") return FORM_WORDS.dateRefused;
  return `Choose a ${FIELD_NAMES[field] ?? "value"} from the list.`;
}

/** A refusal as the screen sees it: the problem's kind and, for a 400, the field it names. */
export interface InteractionProblem {
  kind: ProblemKind;
  field?: string;
}

/**
 * The message for a refused save, chosen by the problem's type alone (never its title). A 400 that names a field is
 * shown beside the field and gets no summary here (the caller asks `fieldProblemWords`).
 */
export function interactionSaveMessage(problem: InteractionProblem): ProblemMessage {
  switch (problem.kind) {
    case "bad_request": return { lines: [FORM_WORDS.requestRefused] };
    case "not_allowed": return { lines: [FORM_WORDS.notAllowed] };
    case "conflict": return { lines: [FORM_WORDS.conflict], action: "reload" };
    // Reload is how the edit form checks: without it a change someone else moved past could never be saved (FR-017).
    case "outcome_unknown": return { lines: [FORM_WORDS.couldNotConfirm], action: "reload" };
    case "log_unavailable": return { lines: [FORM_WORDS.logUnavailable] };
    case "unavailable": case "incomplete_settings": return { lines: [FORM_WORDS.couldNotSave] };
    default: return problemMessage(problem.kind, "save");
  }
}

/** The problems M-02 answers: the history could not be got, and trying again in a minute may help. */
const BUSY_KINDS: readonly ProblemKind[] = ["throttled", "unavailable", "no_answer"];

/**
 * What to tell the user when a timeline read fails. A reply the app cannot read as a problem is treated as busy, so
 * nothing is ever shown as loaded and no raw error text reaches the screen.
 */
export function timelineProblemMessage(failure: unknown): string {
  if (!(failure instanceof RecordsProblem) || BUSY_KINDS.includes(failure.kind)) return TIMELINE_MESSAGES.busy;
  return problemMessage(failure.kind, "read").lines.join(" ");
}
