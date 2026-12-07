// Every fixed sentence the Ask pane shows, in one place (F-028 data-model §6; FR-006, FR-009, NFR-UX-09, NFR-UX-10).
// Plain English at about Year 8: each says what happened and what to do next. None is ever shown with the AI label,
// a source or answer text. A reply the pane does not know is MSG-HUB-UNAVAILABLE, so an unknown outcome is never
// shown as an answer (fail closed).
import { QUESTION_LIMIT } from "./ask-limits";

export const MESSAGE_IDS = [
  "MSG-NO-SOURCES", "MSG-WITHHELD", "MSG-WRITE-REFUSED", "MSG-DECLINED", "MSG-AI-OFF", "MSG-AI-UNAVAILABLE", "MSG-BUSY",
  "MSG-TIMED-OUT", "MSG-BAD-DATA", "MSG-QUESTION-LENGTH", "MSG-QUESTION-EMPTY", "MSG-ONE-AT-A-TIME", "MSG-HUB-UNAVAILABLE",
  "MSG-SIGNED-OUT", "MSG-NOT-ALLOWED", "MSG-NO-ANSWER",
] as const;
export type MessageId = (typeof MESSAGE_IDS)[number];

const FIXED_TEXT: Record<Exclude<MessageId, "MSG-BUSY">, string> = {
  "MSG-NO-SOURCES": "No sources found for this question. Try asking it another way, or use search.",
  "MSG-WITHHELD": "This answer could not be shown. Try asking your question another way.",
  "MSG-WRITE-REFUSED": "The assistant cannot create or change records. To make a change, open the record and change it there.",
  "MSG-DECLINED": "The assistant only answers questions about the hub's records and documents. It does not give opinions about people beyond what the records say. Try asking about meetings, commitments or other records.",
  "MSG-AI-OFF": "AI is switched off. Records, search and dashboards still work.",
  "MSG-AI-UNAVAILABLE": "AI is not available right now. Try again later. Records, search and dashboards still work.",
  "MSG-TIMED-OUT": "Your question took too long to answer. Try again.",
  "MSG-BAD-DATA": "The hub could not read the assistant's reply. Try again.",
  "MSG-QUESTION-LENGTH": `Type a question of up to ${QUESTION_LIMIT.toLocaleString("en-AU")} characters.`,
  "MSG-QUESTION-EMPTY": "Type a question first.",
  "MSG-ONE-AT-A-TIME": "One question at a time. Wait for the answer, then ask again.",
  "MSG-HUB-UNAVAILABLE": "The hub could not finish your question. Try again later.",
  "MSG-SIGNED-OUT": "Your session has ended. Sign in again to ask your question.",
  "MSG-NOT-ALLOWED": "You do not have access to the assistant. Ask your hub administrator if you need it.",
  "MSG-NO-ANSWER": "The hub did not answer. Check your connection and try again.",
};

/** The text of one message. `MSG-BUSY` names the wait from `Retry-After`, or "a minute" when there was none. */
export function messageText(id: MessageId, retryAfterSeconds?: number): string {
  if (id === "MSG-BUSY") {
    return `The assistant is busy. Try again in ${retryAfterSeconds === undefined ? "a minute" : `${retryAfterSeconds} seconds`}.`;
  }
  return FIXED_TEXT[id];
}

/** The `outcome` values of a 200 reply that show a message and nothing else (never `answered`). */
const MESSAGE_OF_OUTCOME: Record<string, MessageId> = {
  no_sources_found: "MSG-NO-SOURCES",
  answer_withheld: "MSG-WITHHELD",
  write_refused: "MSG-WRITE-REFUSED",
  declined: "MSG-DECLINED",
  ai_switched_off: "MSG-AI-OFF",
  ai_unavailable: "MSG-AI-UNAVAILABLE",
};

/** The message for a 200 outcome; any outcome not listed (including one a later backend adds) is MSG-HUB-UNAVAILABLE. */
export function messageIdForOutcome(outcome: unknown): MessageId {
  return (typeof outcome === "string" ? MESSAGE_OF_OUTCOME[outcome] : undefined) ?? "MSG-HUB-UNAVAILABLE";
}

/** The message for a problem reply, by the kind read from the problem `type` (never its title). */
export function messageIdForProblem(kind: string, field?: string): MessageId {
  switch (kind) {
    case "throttled": return "MSG-BUSY";
    case "timeout": return "MSG-TIMED-OUT";
    case "bad_data": return "MSG-BAD-DATA";
    case "bad_request": return field === "question" ? "MSG-QUESTION-LENGTH" : "MSG-HUB-UNAVAILABLE";
    case "not_signed_in": case "token_predates_change": return "MSG-SIGNED-OUT";
    case "not_allowed": return "MSG-NOT-ALLOWED";
    case "no_answer": return "MSG-NO-ANSWER";
    default: return "MSG-HUB-UNAVAILABLE";
  }
}
