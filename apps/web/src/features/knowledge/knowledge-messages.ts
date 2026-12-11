// The words of the knowledge session screens (F-033 UI-07, UI-08; data-model §8, DEC-F033-15). A code the backend sends as the `detail`
// of a 409 or of the unavailable AI becomes the approved words here; a code that is not listed gets the general words, and no code is
// ever shown. The five steps are P-08's states, in order.
import { RecordsProblem } from "../../shared/records/records-client";
import { MIGRATION_WORDS } from "../migration/migration-messages";
import type { KnowledgeSession } from "./knowledge-client";

export const STEPS = ["planned", "held", "proposed", "confirmed", "closed"] as const;
export const STEP_WORDS: Record<(typeof STEPS)[number], string> = { planned: "Planned", held: "Held", proposed: "Proposed", confirmed: "Confirmed", closed: "Closed" };

export const KNOWLEDGE_WORDS = {
  title: "Knowledge sessions",
  none: "No sessions yet.",
  plan: "Plan a session",
  attach: "Attach the transcript (a .txt file)",
  askForSuggestions: "Ask for suggestions",
  aiSuggested: "AI suggested",
  hidden: MIGRATION_WORDS.hidden,
  noProposals: "No suggestions yet.",
  addYourself: "Add records yourself",
  spotCheck: "Record the spot-check",
  close: "Close the session",
  markHeld: "Mark as held",
  accept: "Accept",
  edit: "Edit",
  reject: "Reject",
  /** data-model §8. */
  ai_unavailable: MIGRATION_WORDS.ai_unavailable,
  not_available_yet: "This kind of record can't be added from a session yet.",
  proposals_open: "Decide every suggestion first.",
  spot_check_missing: "Record the spot-check before you close the session.",
  wrong_status: "The session is not ready for that step.",
  general: "That didn't go through. Try again.",
} as const;

export const KIND_WORDS = { person: "People", interaction: "Interactions", issue: "Issues", "state-of-play": "State of play" } as const;

/** The words for a failed call: the approved words for its code, else the general ones. */
export function failureWords(error: unknown): string {
  if (!(error instanceof RecordsProblem)) return KNOWLEDGE_WORDS.general;
  const code = error.detail;
  return code !== undefined && code in KNOWLEDGE_WORDS && typeof KNOWLEDGE_WORDS[code as keyof typeof KNOWLEDGE_WORDS] === "string"
    && ["ai_unavailable", "not_available_yet", "proposals_open", "spot_check_missing", "wrong_status"].includes(code)
    ? KNOWLEDGE_WORDS[code as "ai_unavailable"] : KNOWLEDGE_WORDS.general;
}

export const isAiUnavailable = (error: unknown): boolean => error instanceof RecordsProblem && error.detail === "ai_unavailable";

/** Where the session is on the five steps (a session's own status). */
export const stepOf = (session: Pick<KnowledgeSession, "status">): number => STEPS.indexOf(session.status);
