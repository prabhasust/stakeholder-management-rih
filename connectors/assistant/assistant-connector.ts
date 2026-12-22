// CON-11, the assistant connector (connector specification §3 to §7; contracts/assistant-port.md; FR-001 to FR-003,
// FR-006, FR-012, FR-015, FR-016, FR-021, FR-022).
// One question is one new conversation, asked as the signed-in user, read to the end, and then forgotten: the
// connector keeps no store and no cache (FR-006). It maps the vendor's reply shape only; what a message with no text
// or no citation means is the BFF's to decide (plan feedback 2 item 10).
// T032 (FR-008 to FR-010, FR-013; connector specification §6): before any call, the user's share of the request limit
// and the breaker; then one attempt, and one retry in a new conversation only for a time-out, 429, 502, 503 or 504,
// all within the 28,000 ms question budget. F-002's shared retry, breaker and limiter do the work.
// F-020 (CR-F020-02; FR-026 to FR-031): `proposeCaptureFields` sends one capture item's source content as one event
// activity and reads back one proposal. It reuses the same filter, limiter, breaker and retry as a question.
import { CircuitBreaker } from "../shared/circuit-breaker";
import { filterDataClasses } from "../shared/data-class-filter";
import { createPerUserRateLimiter, type PerUserRateLimiter } from "../shared/rate-limiter";
import { createPayloadFreeDiagnostic, type ConnectorDiagnostic, type RequestContext } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { parseRetryAfter, retryConnectorCall } from "../shared/retry";
import { readCaptureProposal, type CaptureActivity, type CaptureReading as ReaderReading } from "./capture-proposal-reader";
import { readBriefingLines, type BriefingActivity, type BriefingReading } from "./briefing-lines-reader";
import { API_VERSION, type ConversationAttempt, type ConversationClient } from "./conversation-client";
import {
  BRIEFING_REQUEST_EVENT, CAPTURE_REQUEST_EVENT, captureFieldPaths, loadBriefingContract, loadBriefingInstructionsVersion, loadCaptureContract,
  loadCaptureInstructionsVersion, mapCitationUrl, type BriefingContract, type CaptureContract, type VendorContract,
} from "./mapping";
import {
  ASSISTANT_OPERATIONS, QUESTION_MAX_CHARACTERS, type AskQuestion, type AssistantCallContext, type AssistantFailureCategory,
  type AssistantHealth, type AssistantPort, type AssistantReply, type BriefingLinesReply, type BriefingLinesRequest,
  type CaptureProposalReply, type CaptureProposalRequest,
} from "./port";
import { parseActivityStream, readReply } from "./reply-reader";
import type { AssistantSettings } from "./settings";
import { vendorFailureOf } from "./vendor-errors";

const TARGET = "SYS-009";

/** The failures that count towards opening the breaker: the assistant is slow, down or overloaded (FR-009). */
const BREAKER_CATEGORIES: ReadonlySet<AssistantFailureCategory> = new Set(["timeout", "unavailable", "throttled"]);

/** The diagnostic of one call: F-002's payload-free fields and how many reply activities, and reply parts, were dropped. */
export type AssistantDiagnostic = ConnectorDiagnostic & { droppedActivityCount: number; droppedPartCount?: number };

export interface AssistantConnectorParts {
  settings: AssistantSettings;
  contract: VendorContract;
  /**
   * The capture event's schema file and the version of the capture instruction file (F-020). Left out, they are read from
   * their files when the connector is made, so a missing class or a missing version stops the connector at start.
   */
  captureContract?: CaptureContract;
  captureInstructionsVersion?: string;
  /** The briefing lines event's schema file and the version of the briefing instruction file (F-030); read from their files when left out. */
  briefingContract?: BriefingContract;
  briefingInstructionsVersion?: string;
  client: ConversationClient;
  /** The names of the extra headers the client sends, so the data-class filter sees them too. */
  extraHeaderNames: readonly string[];
  /** How reachability is checked, chosen by the factory for the mode (connector specification §3). */
  healthCheck: { method: "GET" | "POST"; path: string; healthyStatus: number };
  onDiagnostic?: (diagnostic: AssistantDiagnostic) => void;
  /** The breaker's and the limiter's clock. Default `Date.now`; only tests pass another (T-FLT-05). */
  now?: () => number;
}

interface FailureDetails {
  fieldName?: string;
  omittedFieldNames?: string[];
  /** For `throttled`: how long the caller should wait. */
  retryAfterMilliseconds?: number;
  /** Whether one more attempt may help (vendor-errors.ts); never set for a failure found in the hub. */
  retried?: boolean;
  /** The vendor's Retry-After text, for F-002's retry to read. */
  retryAfter?: string;
}

/** A failure found on the way; turned into a result once, at the end of the call. */
class AssistantCallFailed extends Error {
  public constructor(public readonly category: AssistantFailureCategory, public readonly details: FailureDetails = {}) {
    super(category);
  }
}

/** What one question's attempt read: the reply, or none when the messages broke the port's limits (bad data). */
interface AskReading {
  reply: AssistantReply | undefined;
  droppedActivityCount: number;
}

/** What one capture attempt read: the proposal or its absence. Bad data is thrown, never returned. */
type CaptureAttemptReading = Exclude<ReaderReading, { kind: "bad_data" }>;

/** What one briefing attempt read: the lines or their absence. Bad data is thrown, never returned. */
type BriefingAttemptReading = Exclude<BriefingReading, { kind: "bad_data" }>;

/** One attempt's end: what it read, or a failure that is not worth a retry. */
type AttemptOutcome<Reading> =
  | { kind: "read"; reading: Reading }
  | { kind: "failed"; failed: AssistantCallFailed };

export class AssistantConnector implements AssistantPort {
  private readonly breaker: CircuitBreaker;
  private readonly requestLimiter: PerUserRateLimiter;
  private readonly now: () => number;
  private readonly capture: { contract: CaptureContract; instructionsVersion: string };
  private readonly briefing: { contract: BriefingContract; instructionsVersion: string };

  public constructor(private readonly parts: AssistantConnectorParts) {
    const { settings } = parts;
    this.now = parts.now ?? Date.now;
    this.briefing = { contract: parts.briefingContract ?? loadBriefingContract(), instructionsVersion: parts.briefingInstructionsVersion ?? loadBriefingInstructionsVersion() };
    this.capture = {
      contract: parts.captureContract ?? loadCaptureContract(),
      instructionsVersion: parts.captureInstructionsVersion ?? loadCaptureInstructionsVersion(),
    };
    this.breaker = new CircuitBreaker(settings.breakerOpenMilliseconds, settings.breakerFailureThreshold);
    // F-002's limiter keeps each user to half the configured limit. Its other limits are the connector's own; the
    // location is Australia because the data-class filter refuses any other before the limiter is reached.
    this.requestLimiter = createPerUserRateLimiter({
      timeoutMilliseconds: settings.questionBudgetMilliseconds, retryLimit: settings.retryLimit, backOffMilliseconds: settings.backOffMilliseconds,
      circuitBreakerOpenMilliseconds: settings.breakerOpenMilliseconds, processingLocation: "Australia",
      approvedDataClasses: [...settings.approvedDataClasses], rateLimit: settings.requestLimit,
    });
  }

  public capabilities(): ConnectorResult<readonly string[]> {
    return createSuccessResult({ operation: "capabilities", value: ASSISTANT_OPERATIONS });
  }

  public async askQuestion(question: AskQuestion, context: AssistantCallContext): Promise<ConnectorResult<AssistantReply>> {
    const startedAt = Date.now();
    let droppedActivityCount = 0;
    let attempts = 0;
    let result: ConnectorResult<AssistantReply>;
    try {
      // No call is made for anyone but the signed-in user (FR-001).
      if (context.identity.kind !== "signed-in") throw new AssistantCallFailed("forbidden");
      const questionText = question.questionText.trim();
      if (questionText.length === 0 || questionText.length > QUESTION_MAX_CHARACTERS) throw new AssistantCallFailed("bad_data", { fieldName: "questionText" });
      this.checkDataClasses(questionText, question.requestIdentifier);
      this.takeTurn(context.identity.reference);

      const attempt: ConversationAttempt = { userToken: context.userToken, requestIdentifier: question.requestIdentifier };
      const reading = await this.withRetryAndBreaker(() => this.askOnce(attempt, questionText), () => { attempts += 1; });
      droppedActivityCount = reading.droppedActivityCount;
      if (!reading.reply) throw new AssistantCallFailed("bad_data");
      result = createSuccessResult({ operation: "askQuestion", value: reading.reply, durationMilliseconds: Date.now() - startedAt, retryCount: Math.max(0, attempts - 1) });
    } catch (error) {
      result = this.failure("askQuestion", error, startedAt, Math.max(0, attempts - 1));
    }
    this.report("askQuestion", result, startedAt, context.requestContext, { droppedActivityCount });
    return result;
  }

  /**
   * F-020: one capture item's source content, sent as one event activity, and one proposal read back. The same
   * guards as a question, in the same order: only the signed-in user, the data-class filter, the user's share of the
   * request limit, the breaker, then F-002's retry. The reply is read by `capture-proposal-reader.ts`; a reply that
   * is not a whole, valid proposal is `bad_data` and no part of it is passed on (FR-026).
   */
  public async proposeCaptureFields(request: CaptureProposalRequest, context: AssistantCallContext): Promise<ConnectorResult<CaptureProposalReply>> {
    const startedAt = Date.now();
    let dropped = { droppedActivityCount: 0, droppedPartCount: 0 };
    let attempts = 0;
    let result: ConnectorResult<CaptureProposalReply>;
    try {
      if (context.identity.kind !== "signed-in") throw new AssistantCallFailed("forbidden");
      const value = this.captureRequestValue(request);
      this.checkCaptureDataClasses(value, request.requestIdentifier);
      this.takeTurn(context.identity.reference);

      const attempt: ConversationAttempt = { userToken: context.userToken, requestIdentifier: request.requestIdentifier };
      const reading = await this.withRetryAndBreaker(() => this.proposeOnce(attempt, value), () => { attempts += 1; });
      dropped = { droppedActivityCount: reading.droppedActivityCount, droppedPartCount: reading.kind === "proposal" ? reading.droppedPartCount : 0 };
      result = createSuccessResult({ operation: "proposeCaptureFields", value: reading, durationMilliseconds: Date.now() - startedAt, retryCount: Math.max(0, attempts - 1) });
    } catch (error) {
      result = this.failure("proposeCaptureFields", error, startedAt, Math.max(0, attempts - 1));
    }
    // The request's own identifier is the one sent to the assistant, so it is the one the diagnostic carries (T-RID-01).
    this.report("proposeCaptureFields", result, startedAt, { ...context.requestContext, requestIdentifier: request.requestIdentifier }, dropped);
    return result;
  }

  /**
   * F-030 (CR-F030-01; contracts/assistant-briefing-lines-port.md): the ids of the records the user may open, sent as one
   * event activity as the signed-in user, and up to 8 proposed lines read back. The same guards as a capture request, in the
   * same order: only the signed-in user, the request checked against the contract (any name, title or text field is `bad_data`
   * and nothing is sent), the data-class filter, the user's share of the request limit, the breaker, then F-002's retry. The
   * reply is read by `briefing-lines-reader.ts`; it never judges a citation (the BFF does, data-model §7).
   */
  public async proposeBriefingLines(request: BriefingLinesRequest, context: AssistantCallContext): Promise<ConnectorResult<BriefingLinesReply>> {
    const startedAt = Date.now();
    let dropped = { droppedActivityCount: 0, droppedPartCount: 0 };
    let attempts = 0;
    let result: ConnectorResult<BriefingLinesReply>;
    try {
      if (context.identity.kind !== "signed-in") throw new AssistantCallFailed("forbidden");
      const value = this.briefingRequestValue(request);
      this.checkBriefingDataClasses(value, request.requestIdentifier);
      this.takeTurn(context.identity.reference);

      const attempt: ConversationAttempt = { userToken: context.userToken, requestIdentifier: request.requestIdentifier };
      const reading = await this.withRetryAndBreaker(() => this.proposeBriefingOnce(attempt, value), () => { attempts += 1; });
      dropped = { droppedActivityCount: reading.droppedActivityCount, droppedPartCount: reading.kind === "lines" ? reading.droppedPartCount : 0 };
      result = createSuccessResult({ operation: "proposeBriefingLines", value: reading, durationMilliseconds: Date.now() - startedAt, retryCount: Math.max(0, attempts - 1) });
    } catch (error) {
      result = this.failure("proposeBriefingLines", error, startedAt, Math.max(0, attempts - 1));
    }
    this.report("proposeBriefingLines", result, startedAt, { ...context.requestContext, requestIdentifier: request.requestIdentifier }, dropped);
    return result;
  }

  /** The user's share of the request limit, then the breaker (FR-013). Either one refuses with no call. */
  private takeTurn(userReference: string): void {
    const acquired = this.requestLimiter.tryAcquire(userReference, this.now());
    if (!acquired.allowed) throw new AssistantCallFailed("throttled", { retryAfterMilliseconds: acquired.waitMilliseconds });
    if (!this.breaker.canPass(this.now())) throw new AssistantCallFailed("unavailable");
  }

  /**
   * F-002's retry around whole attempts: each attempt is a new conversation (start, then ask). Only a failure the
   * vendor-errors table marks as retried is thrown to the retry; any other ends the question at once. The breaker
   * hears how the assistant itself did, once per question: a success closes it, a time-out, `unavailable` or
   * `throttled` counts towards opening it, and a reply the hub cannot read or a refused token leaves it as it is.
   */
  private async withRetryAndBreaker<Reading>(attemptOnce: () => Promise<Reading>, onAttempt: () => void): Promise<Reading> {
    const { settings } = this.parts;
    let outcome: AttemptOutcome<Reading>;
    try {
      outcome = await retryConnectorCall(async (): Promise<AttemptOutcome<Reading>> => {
        onAttempt();
        try {
          return { kind: "read", reading: await attemptOnce() };
        } catch (error) {
          const failed = error instanceof AssistantCallFailed ? error : new AssistantCallFailed("bad_data");
          // Thrown as F-002's plain failure shape, so its retry reads the category and the Retry-After text.
          if (failed.details.retried) throw { category: failed.category, retryable: true, retryAfter: failed.details.retryAfter };
          return { kind: "failed", failed };
        }
      }, {
        retryLimit: settings.retryLimit,
        backOffMilliseconds: settings.backOffMilliseconds,
        jitterRatio: settings.jitterRatio,
        timeoutMilliseconds: settings.questionBudgetMilliseconds,
        attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
        throttledWhenRetryAfterExceedsBudget: true,
      });
    } catch (thrown) {
      outcome = { kind: "failed", failed: this.failedFromRetry(thrown) };
    }
    if (outcome.kind === "failed") {
      if (BREAKER_CATEGORIES.has(outcome.failed.category)) this.breaker.recordFailure(this.now());
      throw outcome.failed;
    }
    this.breaker.recordSuccess();
    return outcome.reading;
  }

  /** One attempt: a new conversation, the question, and the whole reply read. Throws AssistantCallFailed. */
  private async askOnce(attempt: ConversationAttempt, questionText: string): Promise<AskReading> {
    const conversationId = await this.startConversation(attempt);
    const answered = await this.parts.client.askInConversation(attempt, conversationId, questionText);
    const answerBody = this.bodyOf(answered);
    const parsed = parseActivityStream(answerBody, this.parts.contract.contract);
    if (parsed.kind === "bad_data") throw new AssistantCallFailed("bad_data");
    return readReply(parsed.activities, (url) => mapCitationUrl(url, this.parts.settings.citationOrigins));
  }

  /** One capture attempt: a new conversation, the request event, and the whole reply read. Throws AssistantCallFailed. */
  private async proposeOnce(attempt: ConversationAttempt, value: Record<string, unknown>): Promise<CaptureAttemptReading> {
    const sendEvent = this.parts.client.sendEventInConversation;
    if (!sendEvent) throw new AssistantCallFailed("unavailable");
    const conversationId = await this.startConversation(attempt);
    const answered = await sendEvent.call(this.parts.client, attempt, conversationId, { name: CAPTURE_REQUEST_EVENT, value });
    const parsed = parseActivityStream(this.bodyOf(answered), this.parts.contract.contract);
    if (parsed.kind === "bad_data") throw new AssistantCallFailed("bad_data");
    const reading = readCaptureProposal(parsed.activities as CaptureActivity[], this.capture.contract);
    if (reading.kind === "bad_data") throw new AssistantCallFailed("bad_data");
    return reading;
  }

  /** One briefing attempt: a new conversation, the request event, and the whole reply read. Throws AssistantCallFailed. */
  private async proposeBriefingOnce(attempt: ConversationAttempt, value: Record<string, unknown>): Promise<BriefingAttemptReading> {
    const sendEvent = this.parts.client.sendEventInConversation;
    if (!sendEvent) throw new AssistantCallFailed("unavailable");
    const conversationId = await this.startConversation(attempt);
    const answered = await sendEvent.call(this.parts.client, attempt, conversationId, { name: BRIEFING_REQUEST_EVENT, value });
    const parsed = parseActivityStream(this.bodyOf(answered), this.parts.contract.contract);
    if (parsed.kind === "bad_data") throw new AssistantCallFailed("bad_data");
    const reading = readBriefingLines(parsed.activities as BriefingActivity[], this.briefing.contract);
    if (reading.kind === "bad_data") throw new AssistantCallFailed("bad_data");
    return reading;
  }

  /** What F-002's retry gave up with: the last retried failure, its own time-out, or `throttled` past the budget. */
  private failedFromRetry(thrown: unknown): AssistantCallFailed {
    if (thrown instanceof AssistantCallFailed) return thrown;
    const failure = (typeof thrown === "object" && thrown !== null ? thrown : {}) as { category?: unknown; retryAfter?: unknown; retryAfterMilliseconds?: unknown };
    const category = failure.category === "timeout" || failure.category === "unavailable" || failure.category === "throttled" ? failure.category : "bad_data";
    if (category !== "throttled") return new AssistantCallFailed(category);
    const retryAfterMilliseconds = typeof failure.retryAfterMilliseconds === "number"
      ? failure.retryAfterMilliseconds
      : typeof failure.retryAfter === "string" ? parseRetryAfter(failure.retryAfter, 0) : undefined;
    return new AssistantCallFailed("throttled", { retryAfterMilliseconds: retryAfterMilliseconds || undefined });
  }

  public async health(context: { requestContext: RequestContext }): Promise<ConnectorResult<AssistantHealth>> {
    const startedAt = Date.now();
    const { method, path, healthyStatus } = this.parts.healthCheck;
    const response = await this.parts.client.checkReachable?.({ method, path });
    const reachable = response?.kind === "reply" && response.status === healthyStatus;
    const result = createSuccessResult<AssistantHealth>({
      operation: "health", value: { status: reachable ? "ok" : "unavailable", mode: this.parts.settings.mode }, durationMilliseconds: Date.now() - startedAt,
    });
    this.report("health", result, startedAt, context.requestContext, { droppedActivityCount: 0 });
    return result;
  }

  /**
   * F-002's filter runs before any send, over every field the two calls carry (connector specification §5). Each
   * field's class comes from the contract. If the filter would drop any field, or the location is not Australia,
   * nothing is sent (ASSUMPTION, implementation-notes.md: a question with a field missing is not asked; `forbidden`).
   */
  private checkDataClasses(questionText: string, requestIdentifier: string): void {
    this.refuseUnapproved({
      ...this.fixedOutgoingFields(requestIdentifier),
      "activity.type": "message",
      "activity.text": questionText,
      "activity.textFormat": "plain",
    }, this.parts.contract.outgoingDataClasses);
  }

  /**
   * The same filter for a capture request (F-020): the fixed fields, the event's name, and every field of the request value,
   * each by its path. A field whose class SYS-009 may not receive, such as a planted `opinion` field, refuses the call.
   */
  private checkCaptureDataClasses(value: Record<string, unknown>, requestIdentifier: string): void {
    this.refuseUnapproved({
      ...this.fixedOutgoingFields(requestIdentifier),
      "activity.type": "event",
      "activity.name": CAPTURE_REQUEST_EVENT,
      ...Object.fromEntries(captureFieldPaths(value).map((path) => [path, "request value"])),
    }, { ...this.parts.contract.outgoingDataClasses, ...this.capture.contract.requestClasses });
  }

  /** The same filter for a briefing lines request (F-030): the fixed fields, the event's name, and each field of the value by its path. */
  private checkBriefingDataClasses(value: Record<string, unknown>, requestIdentifier: string): void {
    this.refuseUnapproved({
      ...this.fixedOutgoingFields(requestIdentifier),
      "activity.type": "event",
      "activity.name": BRIEFING_REQUEST_EVENT,
      ...Object.fromEntries(captureFieldPaths(value).map((path) => [path, "request value"])),
    }, { ...this.parts.contract.outgoingDataClasses, ...this.briefing.contract.requestClasses });
  }

  /** The fields every call of a conversation carries, whatever it asks (path, query, headers, start body). */
  private fixedOutgoingFields(requestIdentifier: string): Record<string, unknown> {
    return {
      agentSchemaName: this.parts.settings.agentSchemaName,
      "api-version": API_VERSION,
      "x-ms-client-request-id": requestIdentifier,
      conversationId: "set by the assistant",
      emitStartConversationEvent: false,
      ...Object.fromEntries(this.parts.extraHeaderNames.map((name) => [name, "header"])),
    };
  }

  /** Throws `forbidden`, naming the fields, when the filter would drop any field or the location is not Australia. */
  private refuseUnapproved(outgoing: Record<string, unknown>, classes: Readonly<Record<string, string>>): void {
    const filtered = filterDataClasses({
      value: outgoing,
      approvedDataClasses: { ...classes },
      targetApprovedDataClasses: [...this.parts.settings.approvedDataClasses],
      processingLocation: this.parts.settings.processingLocation === "Australia" ? "Australia" : undefined,
    });
    if (filtered.refused) throw new AssistantCallFailed("forbidden", { omittedFieldNames: filtered.omittedFieldNames });
  }

  /**
   * The request as the event's value: what the caller gave, with the instruction file's version added (any version the
   * caller put in is replaced, NFR-AI-10), checked against the contract. A note, an attachment, any undeclared field, or
   * a value beyond its limits is `bad_data` and nothing is sent (FR-004, P-12).
   */
  private captureRequestValue(request: CaptureProposalRequest): Record<string, unknown> {
    const value = { ...request, instructionsVersion: this.capture.instructionsVersion };
    if (this.capture.contract.validateRequest(value).length > 0) throw new AssistantCallFailed("bad_data");
    return value;
  }

  /**
   * The request as the event's value: what the caller gave with the instruction file's version added (a version the caller put
   * in is replaced, NFR-AI-10), checked against the contract. Any undeclared field, a missing or empty candidate list, or a
   * value beyond its limits is `bad_data` and nothing is sent (FR-023, ADR-F030-02: ids only).
   */
  private briefingRequestValue(request: BriefingLinesRequest): Record<string, unknown> {
    const value = { ...request, instructionsVersion: this.briefing.instructionsVersion };
    if (this.briefing.contract.validateRequest(value).length > 0) throw new AssistantCallFailed("bad_data");
    return value;
  }

  /** Starts the conversation and returns its id. The start reply may hold no activity; it must still be a whole stream. */
  private async startConversation(attempt: ConversationAttempt): Promise<string> {
    const started = await this.parts.client.startConversation(attempt);
    const body = this.bodyOf(started);
    const conversationId = started.kind === "reply" ? started.headers["x-ms-conversationid"] : undefined;
    if (!conversationId || parseActivityStream(body, this.parts.contract.contract).kind === "bad_data") throw new AssistantCallFailed("bad_data");
    return conversationId;
  }

  /** The body of a 2xx reply, or the failure the response stands for, with its retry flag. */
  private bodyOf(response: Awaited<ReturnType<ConversationClient["startConversation"]>>): string {
    const failure = vendorFailureOf(response);
    if (failure) throw new AssistantCallFailed(failure.category, { retried: failure.retried, retryAfter: failure.retryAfter });
    return response.kind === "reply" ? response.body : "";
  }

  private failure(operation: string, error: unknown, startedAt: number, retryCount = 0): ConnectorResult<never> {
    // Anything unexpected is treated as bad data, never passed on as text.
    const failed = error instanceof AssistantCallFailed ? error : new AssistantCallFailed("bad_data");
    return createFailureResult({
      operation, category: failed.category, durationMilliseconds: Date.now() - startedAt, retryCount,
      fieldName: failed.details.fieldName, omittedFieldNames: failed.details.omittedFieldNames,
      retryAfterMilliseconds: failed.details.retryAfterMilliseconds,
    });
  }

  /** One diagnostic per call: names and numbers only, never a question, an answer, a token or an address (FR-017). */
  private report(operation: string, result: ConnectorResult<unknown>, startedAt: number, requestContext: RequestContext, dropped: { droppedActivityCount: number; droppedPartCount?: number }): void {
    this.parts.onDiagnostic?.({
      ...createPayloadFreeDiagnostic({
        target: TARGET, operation, outcome: result.status === "success" ? "success" : result.error.category,
        durationMilliseconds: Date.now() - startedAt, retryCount: result.retryCount,
        omittedFieldNames: result.status === "failure" ? result.error.omittedFieldNames : [],
        requestIdentifier: requestContext.requestIdentifier, correlationIdentifier: requestContext.correlationIdentifier,
      }),
      ...dropped,
    });
  }
}
