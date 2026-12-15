// The words F-050's components say (FR-063, SC-015, NFR-UX-09): second person, no "scope" or "persona", dates as
// "27 Nov 2026". Every task that adds a component adds its words here, so a person can read all of them in one place and
// the words test (tests/unit/design-words.test.ts) can check them. The work-record and feed families are F-051's.

/** Where a record came from, in the words the trust strip shows (data-model.md section 3.2). */
export const TRUST_SOURCE_WORDS = {
  hub: "Entered in the hub",
  directory: "From the directory",
  email: "From an email",
  calendar: "From a calendar meeting",
  imported: "Imported",
} as const;

/** Whether a person has checked the record, in the words the trust strip shows (data-model.md section 3.3). */
export const TRUST_CHECKED_WORDS = {
  "ai-suggested": "AI-suggested, not yet confirmed",
  confirmed: "Confirmed by a person",
  entered: "Entered by a person",
  "not-checked": "Not checked by a person",
} as const;

export const TRUST_UNVERIFIED_WORD = "Unverified";

/**
 * The short words Home's rows show for the same facts, each beside its icon (owner, 15 Dec 2026). The full words above
 * stay on hover and for a screen reader, so nothing is said differently, only shorter.
 */
export const TRUST_SOURCE_SHORT_WORDS: Record<keyof typeof TRUST_SOURCE_WORDS, string> = {
  hub: "Hub",
  directory: "Directory",
  email: "Email",
  calendar: "Calendar",
  imported: "Imported",
};
export const TRUST_CHECKED_SHORT_WORDS: Record<keyof typeof TRUST_CHECKED_WORDS, string> = {
  "ai-suggested": "AI-suggested",
  confirmed: "Confirmed",
  entered: "Entered",
  "not-checked": "Unchecked",
};
/** Who can see the record is a whole sentence from the settings; Home says this word and keeps the sentence for hover. */
export const TRUST_WHO_CAN_SEE_SHORT_WORD = "Access";
/** The name of the strip's region, for a screen reader. */
export const TRUST_STRIP_NAME = "About this record";
/** The sensitivity word for a record that is not sensitive. */
export const GENERAL_SENSITIVITY_WORD = "General";

/** What a hidden value says, the words of a status and of the quick actions, and the shared states (FR-013, FR-063). */
export const HIDDEN_WORD = "Hidden";
export const OVERDUE_WORD = "Overdue";
export const DUE_SOON_WORD = "Due soon";
export const FOLLOW_WORD = "Follow";
export const ROLES_SEEN_WORD = "Roles seen";
/** What the assistant column says before the first question, and when the assistant cannot answer (G3 condition 6d). */
export const ASSISTANT_EMPTY = "Ask a question to get started.";
export const ASSISTANT_UNAVAILABLE = "The assistant is not available right now. You can keep working. Try again later.";
/** What the preview card and a record page say when the record cannot be shown: one body for missing, hidden and archived. */
export const RECORD_NOT_FOUND = "We can't find that record. It may have been removed, or the address may be wrong.";
/** The word a screen reader hears for an unread conversation (the visible mark is an icon). */
export const UNREAD_WORD = "Unread";
