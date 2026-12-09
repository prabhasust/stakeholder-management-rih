// The port of the assistant connector, CON-11 (contracts/assistant-port.md 1.2.0; data-model §2).
// It is the only way hub code reaches the assistant (FR-001, FR-002). The connector maps the vendor's reply shape
// only: it never decides "no sources found"; the BFF's answer-view.ts does (plan feedback 2 item 10).
import type { RequestContext } from "../shared/request-context";
import type { ConnectorResult } from "../shared/result";
import type { ConnectorMode } from "../shared/types";

/** The longest question the hub sends, after trimming (data-model §2). */
export const QUESTION_MAX_CHARACTERS = 2000;
/** The longest answer text the connector passes on. */
export const ANSWER_MAX_CHARACTERS = 20_000;
/**
 * The most citations one answer may carry. 167 is the six-week reference answer (FS-ASK-01: 157 sources in pack 2.12.0)
 * and a margin of 10 (CR-F016-10). It is raised only by change request: each source is read again as the asking user.
 */
export const CITATION_MAX_COUNT = 167;

/** One question. No other field may be sent: nothing from a hub record goes with it (FR-015). */
export interface AskQuestion {
  questionText: string;
  /** UUID v4; sent as x-ms-client-request-id (FR-016). */
  requestIdentifier: string;
}

/** A cited source, as `mapping.ts` turned it into a hub identity. Only `mapping.ts` builds one. */
export type AssistantCitation =
  | { kind: "record"; record: { table: string; id: string } }
  | { kind: "document"; document: { driveId: string; itemId: string } }
  | { kind: "unknown" };

/**
 * The reply in the vendor's terms: a message with its text and citations, no message at all, the write refusal
 * event, or the decline event (`srih.declined`, CR-F028-02: the assistant will not answer an off-topic question or an
 * opinion about a person; it carries no text). A message may have empty text or no citation; what that means is the BFF's to decide.
 */
export type AssistantReply =
  | { kind: "message"; answerText: string; citations: AssistantCitation[] }
  | { kind: "no_message" }
  | { kind: "write_refused" }
  | { kind: "declined" };

/** The failure categories the port may return (a subset of F-002's shared categories). */
export type AssistantFailureCategory = "throttled" | "timeout" | "bad_data" | "unavailable" | "unauthorised" | "forbidden";

/** Who is asking, and the token the assistant receives. A `service` identity is refused (FR-001). */
export interface AssistantCallContext {
  identity: { kind: "signed-in" | "service"; reference: string };
  /** The user's delegated token; never logged. */
  userToken: string;
  requestContext: RequestContext;
}

export interface AssistantHealth {
  status: "ok" | "unavailable";
  mode: ConnectorMode;
}

/** The operations of CON-11, and nothing else (FR-002). */
export const ASSISTANT_OPERATIONS = ["askQuestion", "health", "capabilities"] as const;

export interface AssistantPort {
  /** Ask one question as the user. One new conversation per call; nothing kept afterwards (FR-006). */
  askQuestion(question: AskQuestion, context: AssistantCallContext): Promise<ConnectorResult<AssistantReply>>;
  /** Reachability only: starts no conversation and sends no question (Story 6 scenario 7). */
  health(context: { requestContext: RequestContext }): Promise<ConnectorResult<AssistantHealth>>;
  /** `["askQuestion", "health", "capabilities"]`. */
  capabilities(): ConnectorResult<readonly string[]>;
}
