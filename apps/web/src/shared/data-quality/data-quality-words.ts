// F-031 T019 (FR-005, FR-007, FR-010, FR-028, NFR-UX-09, NFR-UX-10; contracts/data-quality-screens-ui.md UI-05, UI-06, UI-07):
// the words of the Data quality page, the record section and the digest page's refusals. A refusal is told apart by its
// problem kind, the field it names and, for two of them, a fixed sentence the backend sends; the screen never sees the refusal
// reason (the backend keeps it in the log, BE-12). Anything with no words of its own gets F-013's message, so the hub speaks
// alike everywhere. Every message says what happened and what to do next. The word "scope" never appears (FS 9.6).
// Shared (not under `features/`) because the record pages of F-014 and F-022 show the same flags.
import { problemMessage, type ProblemContext, type ProblemKind, type ProblemMessage } from "../records/problem-messages";

/** The two fixed sentences the backend sends in a problem's `detail` (`bff/api/data-quality-problems.ts` holds the same two; a test compares). */
export const ARCHIVED_RECORD_SENTENCE = "This record is archived, so it cannot be changed.";
export const SETTINGS_UNAVAILABLE_SENTENCE = "Some data quality information is unavailable right now because a setting cannot be read.";

/** UI-05 and UI-06, by name. A screen names a word by its key, never by its text. */
export const DATA_QUALITY_WORDS = {
  // UI-05: flags and reasons. A screen reader reads the same words as a sighted user sees.
  reviewOverdue: "Review overdue",
  reviewDueToday: "Review due today",
  noContact: (days: number): string => `No confirmed contact in ${days} days`,
  moved: "Moved",
  left: "Left",
  unverified: "Unverified",
  noSteward: "No steward",
  stewardLeft: "Steward has left",
  stewardNoRole: "Steward no longer has the role",
  stewardCannotOpen: "Steward can no longer see this record",
  // UI-06: dialogs and messages.
  chooseSteward: "Choose a steward",
  stewardNotEligible: "This person cannot be steward of this record. Choose someone from the list.",
  recertified: (nextReview: string): string => `Recertified. Next review: ${nextReview}.`,
  recertifyConflict: "Someone else recertified or changed this record a moment ago. It has been reloaded.",
  notAllowedOnAction: "You cannot do this for this record.",
  archived: ARCHIVED_RECORD_SENTENCE,
  // UI-07: a setting that cannot be read.
  settingsUnavailable: `${SETTINGS_UNAVAILABLE_SENTENCE} Support has been told. Try again later.`,
} as const;

/** Every message of UI-05 to UI-07 that is fixed text, for the reading-level and no-code checks (NFR-UX-09, T104). */
export const DATA_QUALITY_MESSAGE_TABLE: readonly string[] = [
  DATA_QUALITY_WORDS.reviewOverdue, DATA_QUALITY_WORDS.reviewDueToday, DATA_QUALITY_WORDS.noContact(60),
  DATA_QUALITY_WORDS.moved, DATA_QUALITY_WORDS.left, DATA_QUALITY_WORDS.unverified, DATA_QUALITY_WORDS.noSteward,
  DATA_QUALITY_WORDS.stewardLeft, DATA_QUALITY_WORDS.stewardNoRole, DATA_QUALITY_WORDS.stewardCannotOpen,
  DATA_QUALITY_WORDS.chooseSteward, DATA_QUALITY_WORDS.stewardNotEligible, DATA_QUALITY_WORDS.recertified("12 March 2027"),
  DATA_QUALITY_WORDS.recertifyConflict, DATA_QUALITY_WORDS.notAllowedOnAction, DATA_QUALITY_WORDS.archived,
  DATA_QUALITY_WORDS.settingsUnavailable,
  // The words of F-013 that a refusal of these doors falls back on.
  ...(["not_found", "bad_request", "not_allowed", "conflict", "unavailable", "throttled"] as const).flatMap((kind) => problemMessage(kind, "save").lines),
];

/** What a screen knows of a refusal: the problem's type, and the field or fixed sentence when it has one. */
export interface DataQualityProblem {
  kind: ProblemKind;
  field?: string;
  detail?: string;
}

/**
 * The message for a refusal of a data quality or digest door (UI-06, UI-07). A 400 on `steward` is the one body for every
 * reason a named person cannot be steward. A 403 with the archived sentence is an archived record; any other 403 is the plain
 * "cannot do this". A 503 with the settings sentence is UI-07. A 409 or 412 on a save is two recertifications at once.
 * Anything else, and every read that is refused or missing, gets F-013's words.
 */
export function dataQualityMessage(problem: DataQualityProblem, context: ProblemContext = "save"): ProblemMessage {
  if (context === "save") {
    if (problem.kind === "bad_request" && problem.field === "steward") return { lines: [DATA_QUALITY_WORDS.stewardNotEligible] };
    if (problem.kind === "not_allowed" && problem.detail === ARCHIVED_RECORD_SENTENCE) return { lines: [DATA_QUALITY_WORDS.archived] };
    if (problem.kind === "not_allowed") return { lines: [DATA_QUALITY_WORDS.notAllowedOnAction] };
    if (problem.kind === "conflict") return { lines: [DATA_QUALITY_WORDS.recertifyConflict], action: "reload" };
  }
  if (problem.kind === "unavailable" && problem.detail === SETTINGS_UNAVAILABLE_SENTENCE) return { lines: [DATA_QUALITY_WORDS.settingsUnavailable] };
  return problemMessage(problem.kind, context);
}
