// What the pane shows for one ask: an answer, or one fixed message (F-028 FR-004 to FR-006; data-model §3 and §6).
// An answer is shown only when the reply says `answered`, holds text and holds at least one source with a hub link;
// anything less is a fixed message with no AI label, no source and no answer text (fail closed, FR-003).
import type { AskResult } from "./api/ask-client";
import { messageIdForOutcome, messageIdForProblem, type MessageId } from "./ask-messages";

export interface PaneSource {
  title: string;
  /** A hub route, exactly as the backend sent it (F-019: built from the hub's own read, never the assistant's text). */
  link: string;
}

export type PaneReply =
  | { kind: "answer"; text: string; sources: PaneSource[] }
  | { kind: "message"; messageId: MessageId; retryAfterSeconds?: number };

/** A link that stays inside the hub: one `/` first, never `//` (another site) and never a scheme. */
function isHubRoute(link: unknown): link is string {
  return typeof link === "string" && link.startsWith("/") && !link.startsWith("//") && !link.includes("\\") && !/[\u0000-\u001f]/.test(link);
}

function sourcesOf(value: unknown): PaneSource[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: unknown): PaneSource[] => {
    const { title, link } = (typeof entry === "object" && entry !== null ? entry : {}) as { title?: unknown; link?: unknown };
    return typeof title === "string" && title !== "" && isHubRoute(link) ? [{ title, link }] : [];
  });
}

/** Turns what came back into what to show. Pure, so every outcome can be tested without a page. */
export function paneReplyOf(result: AskResult): PaneReply {
  if (result.kind === "no_answer") return { kind: "message", messageId: "MSG-NO-ANSWER" };
  if (result.kind === "problem") {
    return { kind: "message", messageId: messageIdForProblem(result.problem, result.field), retryAfterSeconds: result.retryAfterSeconds };
  }
  const body = (typeof result.body === "object" && result.body !== null ? result.body : {}) as Record<string, unknown>;
  if (body.outcome !== "answered") return { kind: "message", messageId: messageIdForOutcome(body.outcome) };
  const sources = sourcesOf(body.sources);
  if (typeof body.answerText !== "string" || body.answerText.trim() === "" || sources.length === 0) {
    return { kind: "message", messageId: "MSG-NO-SOURCES" };
  }
  return { kind: "answer", text: body.answerText, sources };
}
