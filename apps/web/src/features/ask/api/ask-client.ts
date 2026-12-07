// The Ask pane's two calls to the backend-for-frontend (F-028 FR-002, NFR-INT-06): ask one question, and read the
// suggested questions. Both go through the shared client, so each carries the user's token and an X-Request-Id, and
// neither calls any other address. The problem kind is read from the problem `type`, never from its title.
//
// This file only sorts what came back; what to show for it is `useAskQuestion`'s and `ask-messages.ts`'s.
import { BffError, type BffClient } from "../../../shared/api/bff-client";
import { newRequestId } from "../../../shared/request-id";
import type { components } from "../ask-types";

export type AssistantAnswer = components["schemas"]["AssistantAnswer"];

const PROBLEM_PREFIX = "urn:srih:problem:";

/** What one ask came to, before it is turned into something to show. */
export type AskResult =
  | { kind: "body"; requestId: string; body: unknown }
  | { kind: "problem"; requestId: string; problem: string; field?: string; retryAfterSeconds?: number }
  /** The hub did not answer at all (a network failure). */
  | { kind: "no_answer"; requestId: string };

export interface AskClient {
  /** `requestId` is the one sent as X-Request-Id; the reply's own `requestId` must equal it. */
  askQuestion: (question: string, signal?: AbortSignal) => Promise<AskResult>;
  /** The questions to suggest, or an empty list for any failure: the person can still ask. */
  getSuggestedQuestions: (signal?: AbortSignal) => Promise<string[]>;
}

/** The problem kind of a failed reply: the part of `type` after `urn:srih:problem:`, or `unavailable` when it has none. */
function problemOf(body: unknown, status: number): { problem: string; field?: string } {
  const { type, field } = (typeof body === "object" && body !== null ? body : {}) as { type?: unknown; field?: unknown };
  if (typeof type === "string" && type.startsWith(PROBLEM_PREFIX)) {
    return { problem: type.slice(PROBLEM_PREFIX.length), field: typeof field === "string" ? field : undefined };
  }
  return { problem: status === 401 ? "not_signed_in" : status === 403 ? "not_allowed" : "unavailable" };
}

export function createAskClient(bff: BffClient & Required<Pick<BffClient, "send">>): AskClient {
  async function askQuestion(question: string, signal?: AbortSignal): Promise<AskResult> {
    const requestId = newRequestId();
    try {
      // The body is exactly `{question}`: nothing from a record, a page or the person goes with it (FR-015).
      const reply = await bff.send({ method: "POST", path: "/api/v1/assistant/questions", body: { question }, requestId, signal });
      if (reply.status === 200) return { kind: "body", requestId, body: reply.body };
      return { kind: "problem", requestId, ...problemOf(reply.body, reply.status), retryAfterSeconds: reply.retryAfterSeconds };
    } catch (error) {
      if (error instanceof BffError) return { kind: "no_answer", requestId };
      throw error;
    }
  }

  async function getSuggestedQuestions(signal?: AbortSignal): Promise<string[]> {
    try {
      const reply = await bff.send({ method: "GET", path: "/api/v1/assistant/suggested-questions", signal });
      const questions = reply.status === 200 ? (reply.body as { questions?: unknown } | undefined)?.questions : undefined;
      return Array.isArray(questions) && questions.every((item) => typeof item === "string") ? (questions as string[]) : [];
    } catch (error) {
      if (error instanceof BffError) return [];
      throw error;
    }
  }

  return { askQuestion, getSuggestedQuestions };
}
