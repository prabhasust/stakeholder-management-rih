// The one mapping from F-019's reply to the interface's reply (FR-024). An answer keeps its text, its AI label and its
// sources exactly as the Ask pane's route made them; every other outcome gets its fixed message and nothing else. The
// problem a failure becomes is the Ask pane's own, so a caller is told the same thing in both places.
import type { AskOutcome } from "../assistant/ask-route";
import { INTERFACE_MESSAGES, type MessageOutcome } from "./interface-messages";
import type { components } from "./interface-types";

export type InterfaceReply = components["schemas"]["InterfaceReply"];

export type InterfaceAnswer =
  | { kind: "reply"; body: InterfaceReply }
  | { kind: "problem"; problem: Extract<AskOutcome, { kind: "problem" }>["problem"]; field?: string; retryAfterSeconds?: number };

/** What the interface says for what F-019's path gave. */
export function interfaceReplyOf(asked: AskOutcome): InterfaceAnswer {
  if (asked.kind === "problem") return asked;
  const { body } = asked;
  if (body.outcome === "answered") {
    // Only the four fields of an answer are copied: nothing else F-019's body holds can reach the other assistant.
    return { kind: "reply", body: { outcome: "answered", requestId: body.requestId, aiGenerated: true, answerText: body.answerText, sources: body.sources } as InterfaceReply };
  }
  return { kind: "reply", body: { outcome: body.outcome, requestId: body.requestId, message: INTERFACE_MESSAGES[body.outcome as MessageOutcome] } };
}
