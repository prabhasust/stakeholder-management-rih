// The one plain-words message for each problem a record door can give, per context (F-013 FR-025, FR-034,
// DEC-F013-06). The table is in specs/013-record-screens-framework/contracts/record-door-conventions.md
// "The web app side". The message is chosen by the problem's type only, never by its title text, so a reply
// whose title says "Saved" still shows the right words (TS-38, G3 item 5).
// No message holds a code, status number or identifier (NFR-UX-09).
import { messageFor } from "../../features/sign-in/sign-in-messages";

/** The problem types on F-006's shared list (CR-F013-02 part B), plus `no_answer` when the backend was not reached. */
export type ProblemKind =
  | "bad_request"
  | "not_signed_in"
  | "not_allowed"
  | "not_found"
  | "conflict"
  | "incomplete_settings"
  | "throttled"
  | "unavailable"
  | "log_unavailable"
  | "identity_unavailable"
  | "outcome_unknown"
  | "count_limit_reached"
  | "no_answer";

/** Read: a list, record page or search. Save: a form. */
export type ProblemContext = "read" | "save";

/** What the screen offers beside the message: Try again, Reload (FR-026) or a link to Home (FR-020). */
export type ProblemAction = "try_again" | "reload" | "go_home";

export interface ProblemMessage {
  /** One or two sentences, shown in this order. */
  lines: string[];
  action?: ProblemAction;
}

// F-004 owns the sign-in words, so they are reused here rather than copied.
const signInNotConfirmed = messageFor("not_signed_in");
const signInServiceDown = messageFor("identity_unavailable");
const notFound = "We can't find that record. It may have been removed, or the address may be wrong.";

const readMessages: Record<ProblemKind, ProblemMessage> = {
  bad_request: { lines: ["Something in this request could not be used. Try again."] },
  not_signed_in: { lines: [signInNotConfirmed] },
  not_allowed: { lines: ["You don't have access to this."] },
  not_found: { lines: [notFound], action: "go_home" },
  // The table has no read words for these three; a read never gets them from a correct backend, so the general
  // read failure is shown (ASSUMPTION in implementation-notes.md, fail closed: nothing is shown as loaded).
  conflict: { lines: ["Something went wrong getting these records. Try again."], action: "try_again" },
  outcome_unknown: { lines: ["Something went wrong getting these records. Try again."], action: "try_again" },
  incomplete_settings: { lines: ["Something went wrong getting these records. Try again."], action: "try_again" },
  throttled: { lines: ["The hub is busy right now. Try again in a minute."] },
  unavailable: { lines: ["Something went wrong getting these records. Try again."], action: "try_again" },
  log_unavailable: { lines: ["The hub could not record this request, so nothing is shown. Try again later."] },
  // F-051: only Home's charts can meet this; the card adds a link to the list.
  count_limit_reached: { lines: ["There are too many records to chart here."] },
  identity_unavailable: { lines: [signInServiceDown] },
  no_answer: { lines: ["The hub is not available right now. Try again in a few minutes."] },
};

const saveMessages: Record<ProblemKind, ProblemMessage> = {
  // The form also shows its own message beside the field the problem names (FR-022); this is the summary line.
  bad_request: { lines: ["Something in this change could not be used. Check the marked field and try again."] },
  not_signed_in: { lines: [signInNotConfirmed, "Your change was not saved."] },
  not_allowed: { lines: ["You can't make this change. Nothing was changed."] },
  not_found: { lines: [notFound], action: "go_home" },
  conflict: { lines: ["Someone changed this first. Nothing was changed."], action: "reload" },
  // Not on the table either; a save that meets missing settings has changed nothing, as with `unavailable`.
  incomplete_settings: { lines: ["The hub could not save this change. Nothing was changed. Try again."] },
  throttled: { lines: ["The hub is busy right now. Your change was not saved. Try again in a minute."] },
  unavailable: { lines: ["The hub could not save this change. Nothing was changed. Try again."] },
  outcome_unknown: {
    lines: ["The hub could not confirm the change.", "Open the record again to see whether it changed before you try again."],
  },
  log_unavailable: { lines: ["The hub could not record this change. Nothing was changed. Try again later."] },
  // A save never counts records; if it somehow did, nothing was changed.
  count_limit_reached: { lines: ["The hub could not save this change. Nothing was changed. Try again."] },
  identity_unavailable: { lines: [signInServiceDown] },
  no_answer: {
    lines: ["The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes."],
  },
};

/** The message for one problem kind in one context. Returns a copy, so a screen cannot change the table. */
export function problemMessage(kind: ProblemKind, context: ProblemContext): ProblemMessage {
  const message = context === "read" ? readMessages[kind] : saveMessages[kind];
  return { ...message, lines: [...message.lines] };
}
