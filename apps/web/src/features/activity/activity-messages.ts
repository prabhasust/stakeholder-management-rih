// F-035 T011 (FR-025, NFR-UX-09, NFR-002; contracts/activity-screens-ui.md UI-07): the activity screens' words. A refusal is
// told apart by its problem kind and the field it names; the screen never sees the refusal reason (the backend keeps it in
// the log, BE-12). Anything with no words of its own gets F-013's message, so the hub speaks alike everywhere. Every message
// says what happened and what to do next. The word "scope" never appears (FS 9.6).
import { problemMessage, type ProblemKind, type ProblemMessage } from "../../shared/records/problem-messages";

/** UI-07, by message id. The ids are the contract's; a screen names a message by its id, never by its words. */
export const ACTIVITY_WORDS = {
  M01: "Nothing has changed on the records you follow or own in the last 30 days.",
  M01_ACTION: "Find a stakeholder to follow",
  M02: "No changes in the last 30 days.",
  M03: "You are not following any records. Choose Follow on a person, organisation or issue to see its changes here.",
  M04: "Nothing to show for this filter in the last 30 days.",
  M08: "You follow or own more records than the feed can show at once. Some older changes may be missing.",
  M09: "Choose from 1 to 10 colleagues.",
  M11: "No colleague matches that name.",
  M12: "One of the people chosen can't be mentioned. Choose colleagues from the list.",
  M13: "You can't mark your own update as noted.",
} as const;

/** M-10: one line per colleague the mention could not reach, and one for those it did. No reason is given (FR-016). */
export const notSentWords = (name: string): string => `The mention can't be sent to ${name}.`;
export const sentWords = (names: string): string => `Sent to ${names}.`;

/** Every message of UI-07 that is fixed text, for the reading-level check (NFR-002). */
export const ACTIVITY_MESSAGE_TABLE: readonly string[] = [
  ...Object.values(ACTIVITY_WORDS),
  notSentWords("a colleague"),
  sentWords("a colleague"),
  // The words of F-013 that a refusal of these doors falls back on (M-05, M-06, M-07).
  ...(["not_found", "bad_request", "not_allowed", "conflict", "unavailable", "throttled"] as const).flatMap((kind) => problemMessage(kind, "save").lines),
];

/**
 * The message for a refusal of an activity door (M-06, M-07, M-12, M-13). A 400 names its field: `colleagues` (a count or
 * a person who is not a colleague; the picker checks the count itself, M-09, so the server's 400 is M-12) and `item` (the
 * caller's own update). Any other refusal has no words of its own and gets F-013's save message.
 */
export function activityMessage(problem: { kind: ProblemKind; field?: string }): ProblemMessage {
  if (problem.kind === "bad_request" && problem.field === "colleagues") return { lines: [ACTIVITY_WORDS.M12] };
  if (problem.kind === "bad_request" && problem.field === "item") return { lines: [ACTIVITY_WORDS.M13] };
  return problemMessage(problem.kind, "save");
}
