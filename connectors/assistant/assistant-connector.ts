// CON-11, the assistant connector (connector specification §3 to §7; contracts/assistant-port.md; FR-001 to FR-003,
// FR-006, FR-012, FR-015, FR-016, FR-021, FR-022).
// One question is one new conversation, asked as the signed-in user, read to the end, and then forgotten: the
// connector keeps no store and no cache (FR-006). It maps the vendor's reply shape only; what a message with no text
// or no citation means is the BFF's to decide (plan feedback 2 item 10). Retries, the breaker and the request limit
// are added by later tasks (T031, T032).
import { filterDataClasses } from "../shared/data-class-filter";
import { createPayloadFreeDiagnostic, type ConnectorDiagnostic, type RequestContext } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { API_VERSION, type ConversationAttempt, type ConversationClient } from "./conversation-client";
import { mapCitationUrl, type VendorContract } from "./mapping";
import {
  ASSISTANT_OPERATIONS, QUESTION_MAX_CHARACTERS, type AskQuestion, type AssistantCallContext, type AssistantFailureCategory,
  type AssistantHealth, type AssistantPort, type AssistantReply,
} from "./port";
import { parseActivityStream, readReply } from "./reply-reader";
import type { AssistantSettings } from "./settings";
import { failureCategoryOf } from "./vendor-errors";

const TARGET = "SYS-009";

/** The diagnostic of one call: F-002's payload-free fields and how many reply activities were dropped. */
export type AssistantDiagnostic = ConnectorDiagnostic & { droppedActivityCount: number };

export interface AssistantConnectorParts {
  settings: AssistantSettings;
  contract: VendorContract;
  client: ConversationClient;
  /** The names of the extra headers the client sends, so the data-class filter sees them too. */
  extraHeaderNames: readonly string[];
  /** How reachability is checked, chosen by the factory for the mode (connector specification §3). */
  healthCheck: { method: "GET" | "POST"; path: string; healthyStatus: number };
  onDiagnostic?: (diagnostic: AssistantDiagnostic) => void;
}

/** A failure found on the way; turned into a result once, at the end of the call. */
class AssistantCallFailed extends Error {
  public constructor(public readonly category: AssistantFailureCategory, public readonly details: { fieldName?: string; omittedFieldNames?: string[] } = {}) {
    super(category);
  }
}

export class AssistantConnector implements AssistantPort {
  public constructor(private readonly parts: AssistantConnectorParts) {}

  public capabilities(): ConnectorResult<readonly string[]> {
    return createSuccessResult({ operation: "capabilities", value: ASSISTANT_OPERATIONS });
  }

  public async askQuestion(question: AskQuestion, context: AssistantCallContext): Promise<ConnectorResult<AssistantReply>> {
    const startedAt = Date.now();
    let droppedActivityCount = 0;
    let result: ConnectorResult<AssistantReply>;
    try {
      // No call is made for anyone but the signed-in user (FR-001).
      if (context.identity.kind !== "signed-in") throw new AssistantCallFailed("forbidden");
      const questionText = question.questionText.trim();
      if (questionText.length === 0 || questionText.length > QUESTION_MAX_CHARACTERS) throw new AssistantCallFailed("bad_data", { fieldName: "questionText" });
      this.checkDataClasses(questionText, question.requestIdentifier);

      const attempt: ConversationAttempt = { userToken: context.userToken, requestIdentifier: question.requestIdentifier };
      const conversationId = await this.startConversation(attempt);
      const answered = await this.parts.client.askInConversation(attempt, conversationId, questionText);
      const answerBody = this.bodyOf(answered);
      const parsed = parseActivityStream(answerBody, this.parts.contract.contract);
      if (parsed.kind === "bad_data") throw new AssistantCallFailed("bad_data");
      const reading = readReply(parsed.activities, (url) => mapCitationUrl(url, this.parts.settings.citationOrigins));
      droppedActivityCount = reading.droppedActivityCount;
      if (!reading.reply) throw new AssistantCallFailed("bad_data");
      result = createSuccessResult({ operation: "askQuestion", value: reading.reply, durationMilliseconds: Date.now() - startedAt });
    } catch (error) {
      result = this.failure("askQuestion", error, startedAt);
    }
    this.report("askQuestion", result, startedAt, context.requestContext, droppedActivityCount);
    return result;
  }

  public async health(context: { requestContext: RequestContext }): Promise<ConnectorResult<AssistantHealth>> {
    const startedAt = Date.now();
    const { method, path, healthyStatus } = this.parts.healthCheck;
    const response = await this.parts.client.checkReachable?.({ method, path });
    const reachable = response?.kind === "reply" && response.status === healthyStatus;
    const result = createSuccessResult<AssistantHealth>({
      operation: "health", value: { status: reachable ? "ok" : "unavailable", mode: this.parts.settings.mode }, durationMilliseconds: Date.now() - startedAt,
    });
    this.report("health", result, startedAt, context.requestContext, 0);
    return result;
  }

  /**
   * F-002's filter runs before any send, over every field the two calls carry (connector specification §5). Each
   * field's class comes from the contract. If the filter would drop any field, or the location is not Australia,
   * nothing is sent (ASSUMPTION, implementation-notes.md: a question with a field missing is not asked; `forbidden`).
   */
  private checkDataClasses(questionText: string, requestIdentifier: string): void {
    const outgoing: Record<string, unknown> = {
      agentSchemaName: this.parts.settings.agentSchemaName,
      "api-version": API_VERSION,
      "x-ms-client-request-id": requestIdentifier,
      conversationId: "set by the assistant",
      emitStartConversationEvent: false,
      "activity.type": "message",
      "activity.text": questionText,
      "activity.textFormat": "plain",
      ...Object.fromEntries(this.parts.extraHeaderNames.map((name) => [name, "header"])),
    };
    const filtered = filterDataClasses({
      value: outgoing,
      approvedDataClasses: { ...this.parts.contract.outgoingDataClasses },
      targetApprovedDataClasses: [...this.parts.settings.approvedDataClasses],
      processingLocation: this.parts.settings.processingLocation === "Australia" ? "Australia" : undefined,
    });
    if (filtered.refused) throw new AssistantCallFailed("forbidden", { omittedFieldNames: filtered.omittedFieldNames });
  }

  /** Starts the conversation and returns its id. The start reply may hold no activity; it must still be a whole stream. */
  private async startConversation(attempt: ConversationAttempt): Promise<string> {
    const started = await this.parts.client.startConversation(attempt);
    const body = this.bodyOf(started);
    const conversationId = started.kind === "reply" ? started.headers["x-ms-conversationid"] : undefined;
    if (!conversationId || parseActivityStream(body, this.parts.contract.contract).kind === "bad_data") throw new AssistantCallFailed("bad_data");
    return conversationId;
  }

  /** The body of a 2xx reply, or the failure the response stands for. */
  private bodyOf(response: Awaited<ReturnType<ConversationClient["startConversation"]>>): string {
    const category = failureCategoryOf(response);
    if (category) throw new AssistantCallFailed(category);
    return response.kind === "reply" ? response.body : "";
  }

  private failure(operation: string, error: unknown, startedAt: number): ConnectorResult<never> {
    // Anything unexpected is treated as bad data, never passed on as text.
    const failed = error instanceof AssistantCallFailed ? error : new AssistantCallFailed("bad_data");
    return createFailureResult({
      operation, category: failed.category, durationMilliseconds: Date.now() - startedAt, retryCount: 0,
      fieldName: failed.details.fieldName, omittedFieldNames: failed.details.omittedFieldNames,
    });
  }

  /** One diagnostic per call: names and numbers only, never a question, an answer, a token or an address (FR-017). */
  private report(operation: string, result: ConnectorResult<unknown>, startedAt: number, requestContext: RequestContext, droppedActivityCount: number): void {
    this.parts.onDiagnostic?.({
      ...createPayloadFreeDiagnostic({
        target: TARGET, operation, outcome: result.status === "success" ? "success" : result.error.category,
        durationMilliseconds: Date.now() - startedAt, retryCount: result.retryCount,
        omittedFieldNames: result.status === "failure" ? result.error.omittedFieldNames : [],
        requestIdentifier: requestContext.requestIdentifier, correlationIdentifier: requestContext.correlationIdentifier,
      }),
      droppedActivityCount,
    });
  }
}
