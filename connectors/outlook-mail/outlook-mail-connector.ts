// CON-02, the Outlook mail connector: MailPort over Microsoft Graph (FR-001 to FR-004, FR-011, FR-013, FR-019, FR-020,
// FR-023, NFR-002; contracts/outlook-ports.md). It reads one message the signed-in user chose to save, from their own
// mailbox, and a file attached to it. Every call goes: the common refusals in the contract's order (who is calling,
// then the inputs; mode and location are refused by the factory) -> for each request, the per-user limiter, then the
// breaker -> the Graph request(s) -> the reply checked against the contract -> the one mapping to hub names. A failure
// at any step becomes a ConnectorResult with a shared category.
//
// Each request is repeated, cut off and counted by the breaker as DEC-F017-05 says (`guarded`). Every request of a call
// sends the caller's request id as `client-request-id`, and each call ends with one payload-free diagnostic (`run`).
// The mail connector sends no request body (GET only), so F-002's data-class filter has nothing to run on here; the
// classes SYS-002 may receive are in settings.ts for the day a body is added (D-19).
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { CircuitBreaker, type CircuitBreakerState } from "../shared/circuit-breaker";
import { createPerUserRateLimiter, type PerUserRateLimiter } from "../shared/rate-limiter";
import { createPayloadFreeDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { retryConnectorCall } from "../shared/retry";
import { checkReply, GraphClient } from "./graph-client";
import { toAttachmentContent, toSavedMessage, type GraphAttachment, type GraphMessage } from "./mapping";
import {
  MAIL_PORT_CAPABILITIES,
  type AttachmentContent,
  type CallContext,
  type HealthReport,
  type MailCapability,
  type MailPort,
  type SavedMessage,
} from "./port";
import type { OutlookMailSettings } from "./settings";
import { asFailure, failureOfReply, isFailure, makeFailure } from "./vendor-errors";

/**
 * What one call notes while it runs, for its result and its diagnostic: the retries and the request id every request
 * of the call sends. Each call gets its own notes for as long as it runs; nothing is kept after it returns.
 */
interface CallNotes {
  retryCount: number;
  requestIdentifier: string;
}
const callNotes = new AsyncLocalStorage<CallNotes>();

const TARGET = "CON-02";
/** The fields `getMessage` asks for, and the attachment list with them (contract `$select`, `$expand`). */
const MESSAGE_SELECT = "id,internetMessageId,conversationId,subject,sentDateTime,receivedDateTime,from,toRecipients,ccRecipients,body";
const MESSAGE_EXPAND = "attachments($select=id,name,contentType,size,isInline)";
/** A Graph id: the contract's GraphId (1 to 512 characters). */
const GRAPH_ID = /^[A-Za-z0-9=+/_-]{1,512}$/;
const MAX_TOKEN_LENGTH = 8_192;
/** What `client-request-id` may hold (contract: at most 64 characters); another value is replaced by a new UUID (D-20). */
const REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;

export class OutlookMailConnector implements MailPort {
  /** The Graph client. Public so the test harness can watch requests leave; nothing else uses it. */
  public readonly client: GraphClient;
  /** One breaker for the mail service: it is Outlook that is down, not one user's calls. */
  private readonly breaker: CircuitBreaker;
  /** One window per user, at half the configured limit (F-002); it holds counts only. */
  private readonly limiter: PerUserRateLimiter;

  public constructor(private readonly settings: OutlookMailSettings) {
    const limits = settings.limits;
    this.client = new GraphClient(settings);
    this.breaker = new CircuitBreaker(limits.breakerOpenMilliseconds, limits.breakerFailureThreshold);
    this.limiter = createPerUserRateLimiter({
      timeoutMilliseconds: limits.attemptTimeoutMilliseconds,
      retryLimit: limits.retryLimit,
      backOffMilliseconds: limits.backOffMilliseconds,
      circuitBreakerOpenMilliseconds: limits.breakerOpenMilliseconds,
      processingLocation: settings.processingLocation,
      approvedDataClasses: [...settings.approvedDataClasses],
      rateLimit: settings.requestLimit,
    });
  }

  public async readSavedMessage(context: CallContext, messageRef: string): Promise<ConnectorResult<SavedMessage>> {
    return this.run("readSavedMessage", context, async () => {
      this.refuseCaller(context);
      this.refuseReference(messageRef, "messageRef");
      return toSavedMessage(await this.getMessage(context, messageRef));
    });
  }

  public async readAttachment(context: CallContext, messageRef: string, attachmentRef: string): Promise<ConnectorResult<AttachmentContent>> {
    return this.run("readAttachment", context, async () => {
      this.refuseCaller(context);
      this.refuseReference(messageRef, "messageRef");
      this.refuseReference(attachmentRef, "attachmentRef");
      // The attachment list comes with the message, so the kind and size are known before any content is asked for.
      const message = await this.getMessage(context, messageRef);
      const listed = message.attachments.find((attachment) => attachment.id === attachmentRef);
      if (!listed) throw makeFailure("not_found");
      // An attached message or a link is listed, never read (FR-004, Q6).
      if (listed["@odata.type"] !== "#microsoft.graph.fileAttachment") throw makeFailure("forbidden", { ruleId: "not_read" });
      if (listed.size > this.settings.attachmentCeilingBytes) throw makeFailure("bad_data", { ruleId: "attachment_too_large" });

      const attachment = await this.getAttachment(context, messageRef, attachmentRef);
      if (attachment["@odata.type"] !== "#microsoft.graph.fileAttachment") throw makeFailure("bad_data");
      const content = toAttachmentContent(attachment);
      // The listed size is what Graph says; the decoded size is what was sent. Both must be within the ceiling.
      if (content.content.length > this.settings.attachmentCeilingBytes) throw makeFailure("bad_data", { ruleId: "attachment_too_large" });
      return content;
    });
  }

  /**
   * Available when a TLS connection to the configured address is made and the breaker lets calls through (FR-011).
   * No token is sent and no mailbox is read; the answer is a value, never a failure.
   */
  public async health(): Promise<HealthReport> {
    // canPass first: a breaker whose open period has ended closes here, as it would for the next call.
    const passes = this.breaker.canPass();
    const reachable = await this.client.canConnect(this.settings.limits.attemptTimeoutMilliseconds);
    return { state: reachable && passes ? "available" : "unavailable", breaker: this.breaker.getState() };
  }

  public capabilities(): readonly MailCapability[] {
    return [...MAIL_PORT_CAPABILITIES];
  }

  /**
   * Test-only state report (T-STL-01): what the connector holds between calls. Only the breaker state and the limiter
   * counts, keyed by user reference; never a message, an attachment, a token or a message reference.
   */
  public stateReport(): { breaker: CircuitBreakerState; limiterCounts: Record<string, number> } {
    const limiterCounts = Object.fromEntries(this.limiter.usageReport().map((usage) => [usage.user, usage.requestsInWindow]));
    return { breaker: this.breaker.getState(), limiterCounts };
  }

  /**
   * Runs one operation, turns what it returns or throws into a ConnectorResult, and sends one payload-free diagnostic:
   * target, operation, outcome (`success` or the category), duration, retries and request id (FR-023).
   */
  private async run<T>(operation: string, context: CallContext, step: () => Promise<T>): Promise<ConnectorResult<T>> {
    const started = performance.now();
    const notes: CallNotes = { retryCount: 0, requestIdentifier: requestIdentifierOf(context) };
    let result: ConnectorResult<T>;
    try {
      const value = await callNotes.run(notes, step);
      result = createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: notes.retryCount });
    } catch (error) {
      const failure = asFailure(error);
      result = createFailureResult({
        operation,
        category: failure.category,
        durationMilliseconds: performance.now() - started,
        retryCount: notes.retryCount,
        retryAfterMilliseconds: failure.retryAfterMilliseconds,
        fieldName: failure.fieldName,
        ruleId: failure.ruleId,
      });
    }
    this.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET,
      operation,
      outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: result.durationMilliseconds,
      retryCount: notes.retryCount,
      requestIdentifier: notes.requestIdentifier,
      correlationIdentifier: context?.requestContext?.correlationIdentifier,
    }));
    return result;
  }

  /** Only a signed-in user with their own token may read mail (FR-001, Q2): a service identity is refused. */
  private refuseCaller(context: CallContext): void {
    const token = context.userToken;
    if (context.identity.kind !== "signed-in" || !token || token.length > MAX_TOKEN_LENGTH) throw makeFailure("unauthorised");
  }

  private refuseReference(reference: string, fieldName: string): void {
    if (typeof reference !== "string" || !GRAPH_ID.test(reference)) throw makeFailure("bad_data", { fieldName });
  }

  /** Counts one request for the user, or refuses it `throttled` with the wait until their next window (NFR-002). */
  private refuseOverLimit(context: CallContext): void {
    const acquired = this.limiter.tryAcquire(context.identity.reference);
    if (!acquired.allowed) throw makeFailure("throttled", { retryAfterMilliseconds: acquired.waitMilliseconds });
  }

  /** Sends one GET and returns its body checked against the contract, or throws the failure the reply stands for. */
  private async get(context: CallContext, operationId: string, path: string, query?: Record<string, string>): Promise<unknown> {
    // The limiter comes before the breaker (contract order); a held-back request never reaches Outlook.
    this.refuseOverLimit(context);
    const requestIdentifier = callNotes.getStore()?.requestIdentifier ?? randomUUID();
    const reply = await this.guarded(async () => {
      const sent = await this.client.send({
        method: "GET",
        path,
        query,
        token: context.userToken,
        tokenKind: "delegated",
        requestIdentifier,
        attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
      });
      // A throttled or unavailable reply is thrown here so the attempt is repeated; any other reply is the answer.
      const failure = failureOfReply(sent);
      if (failure?.retryable) throw failure;
      return sent;
    });
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    return checkReply(operationId, reply.status, reply.body);
  }

  /**
   * Runs the attempts of one request (DEC-F017-05): refuses at once while the breaker is open, repeats a throttled,
   * unavailable or timed-out attempt within the call budget and never sooner than `Retry-After`, and cuts each attempt
   * off at the attempt limit. The breaker counts a request that ended unavailable or timed out; any other answer from
   * Outlook but throttled resets it. Nothing is queued or kept for later.
   */
  private async guarded<T>(attempt: () => Promise<T>): Promise<T> {
    if (!this.breaker.canPass()) throw makeFailure("unavailable");
    const limits = this.settings.limits;
    let attempts = 0;
    try {
      const value = await retryConnectorCall(() => { attempts += 1; return attempt(); }, {
        retryLimit: limits.retryLimit,
        backOffMilliseconds: limits.backOffMilliseconds,
        timeoutMilliseconds: limits.callBudgetMilliseconds,
        attemptTimeoutMilliseconds: limits.attemptTimeoutMilliseconds,
        jitter: true,
        throttledWhenRetryAfterExceedsBudget: true,
      });
      this.breaker.recordSuccess();
      return value;
    } catch (error) {
      const category = isFailure(error) ? error.category : undefined;
      if (category === "unavailable" || category === "timeout") this.breaker.recordFailure();
      else if (category !== "throttled") this.breaker.recordSuccess();
      throw error;
    } finally {
      const notes = callNotes.getStore();
      if (notes) notes.retryCount += Math.max(0, attempts - 1);
    }
  }

  private async getMessage(context: CallContext, messageRef: string): Promise<GraphMessage> {
    const path = `/me/messages/${encodeURIComponent(messageRef)}`;
    return (await this.get(context, "getMessage", path, { $select: MESSAGE_SELECT, $expand: MESSAGE_EXPAND })) as GraphMessage;
  }

  private async getAttachment(context: CallContext, messageRef: string, attachmentRef: string): Promise<GraphAttachment> {
    const path = `/me/messages/${encodeURIComponent(messageRef)}/attachments/${encodeURIComponent(attachmentRef)}`;
    return (await this.get(context, "getAttachment", path)) as GraphAttachment;
  }
}

/** The caller's request id when it fits `client-request-id`; otherwise a new one, so the call can still be traced. */
function requestIdentifierOf(context: CallContext | undefined): string {
  const given = context?.requestContext?.requestIdentifier;
  return typeof given === "string" && REQUEST_ID.test(given) ? given : randomUUID();
}
