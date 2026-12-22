// The fixed messages of the assistant interface (data-model section 3). One text per non-answer outcome, worded as the Ask
// pane words the same outcome (F-028 data-model section 6), so a person reads the same words in both places. No message holds
// the question, a name, a source or a reason. The BFF does not import web code, so these words exist twice; the test T-ASK-05
// compares this list with `apps/web/src/features/ask/ask-messages.ts` text for text.
import type { components } from "./interface-types";

export type InterfaceOutcome = components["schemas"]["InterfaceOutcome"];
/** Every outcome except `answered`, which carries an answer and no message. */
export type MessageOutcome = Exclude<InterfaceOutcome, "answered">;

export const INTERFACE_MESSAGES: Readonly<Record<MessageOutcome, components["schemas"]["FixedMessage"]>> = {
  no_sources_found: "No sources found for this question. Try asking it another way, or use search.",
  answer_withheld: "This answer could not be shown. Try asking your question another way.",
  write_refused: "The assistant cannot create or change records. To make a change, open the record and change it there.",
  declined: "The assistant only answers questions about the hub's records and documents. It does not give opinions about people beyond what the records say. Try asking about meetings, commitments or other records.",
  ai_switched_off: "AI is switched off. Records, search and dashboards still work.",
  ai_unavailable: "AI is not available right now. Try again later. Records, search and dashboards still work.",
  ask_in_hub: "This answer can only be shown in the hub. Open the hub and ask your question there.",
};
