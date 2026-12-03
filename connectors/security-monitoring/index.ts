// CON-13: sends security events to the client's security monitoring tool (SYS-011). Called only by the dispatch job.
// It has no business rule and no access decision: it maps, limits, retries and reports (connector-specifications.md).
// Simulated mode only in this build: the tool has no sandbox and live is refused outside a client environment.
import type { Clock, SecurityEvent, SecurityMonitoringPort } from "../../packages/security-domain/src/ports";
import { MAX_BATCH_SIZE } from "../../packages/security-domain/src/events/outbox";
import { CircuitBreaker } from "../shared/circuit-breaker";
import { mapTargetStatusToErrorCategory } from "../shared/errors";
import { selectConnectorMode } from "../shared/mode";
import { createPayloadFreeDiagnostic, createRequestContext, type ConnectorDiagnostic } from "../shared/request-context";
import { parseRetryAfter, retryConnectorCall } from "../shared/retry";
import { SHARED_ERROR_CATEGORIES } from "../shared/result";
import { createTargetRateLimiter, type TargetRateLimiter } from "../shared/types";
import type { ConnectorEnvironment, ConnectorMode, SharedErrorCategory } from "../shared/types";
import { ConnectorFailure } from "./failure";
import {
  APPROVED_DATA_CLASSES,
  callBudgetMilliseconds,
  FAILED_CALLS_BEFORE_BREAKER_OPENS,
  JITTER_RATIO,
  REQUESTS_PER_SECOND,
  type SecurityMonitoringLimits,
} from "./limits";
import { toWireEvent } from "./mapping";

export { SECURITY_MONITORING_LIMITS } from "./limits";

/** The path of SIM 5.2 until the client names its product (connector-specifications.md section 3). */
const EVENTS_PATH = "/siem/events";
const IDEMPOTENCY_KEY = /^[A-Za-z0-9-]{8,128}$/;
const DIAGNOSTICS_KEPT = 200;
const TARGET = "SYS-011";

export interface SecurityMonitoringOptions {
  /** The address setting `securityMonitorAddress`. In simulated mode it is the mock run address. */
  address: string;
  /** The key for the tool: a mock token in simulated mode, a key-vault key at the client. Never logged. */
  bearer: string;
  environment: ConnectorEnvironment;
  mode: ConnectorMode;
  limits: SecurityMonitoringLimits;
  /** The connector reads time only from here, so a test can move the breaker period. */
  clock: Clock;
}

/** Only these two are tried again inside one call. A throttled reply goes back to the outbox with the tool's wait. */
function isRetriedInsideTheCall(category: SharedErrorCategory): boolean {
  return category === "timeout" || category === "unavailable";
}

function categoryOfProblem(body: unknown, status: number): SharedErrorCategory {
  const named = (body as { type?: unknown } | undefined)?.type;
  const isShared = typeof named === "string" && (SHARED_ERROR_CATEGORIES as readonly string[]).includes(named);
  return isShared ? named as SharedErrorCategory : mapTargetStatusToErrorCategory(status);
}

/** The shared retry helper reports its own time-out as a plain object with a category; anything unknown counts as unavailable. */
function asConnectorFailure(thrown: unknown): ConnectorFailure {
  if (thrown instanceof ConnectorFailure) return thrown;
  const category = (thrown as { category?: unknown } | null)?.category;
  const known = SHARED_ERROR_CATEGORIES.find((candidate) => candidate === category);
  return new ConnectorFailure(known ?? "unavailable");
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

export class SecurityMonitoringConnector implements SecurityMonitoringPort {
  private readonly breaker: CircuitBreaker;
  private readonly rateLimiter: TargetRateLimiter;
  private readonly recentDiagnostics: ConnectorDiagnostic[] = [];
  private failedCallsInARow = 0;

  public constructor(private readonly options: SecurityMonitoringOptions) {
    // Each of these refuses before anything is sent: no call is made by a connector that may not be enabled.
    selectConnectorMode(options.environment, options.mode);
    if (options.mode === "sandbox") throw new Error("The security monitoring tool has no sandbox: use simulated mode.");
    if (options.limits.processingLocation !== "Australia") {
      throw new Error("The security monitoring tool cannot be enabled until its processing location is recorded as Australia.");
    }
    new URL(options.address);
    if (options.bearer.trim() === "") throw new Error("The security monitoring connector needs its key.");

    this.breaker = new CircuitBreaker(options.limits.circuitBreakerOpenMilliseconds);
    this.rateLimiter = createTargetRateLimiter({
      ...options.limits,
      processingLocation: "Australia",
      approvedDataClasses: APPROVED_DATA_CLASSES,
      rateLimit: { requests: REQUESTS_PER_SECOND, unit: "second" },
    });
  }

  /** Ready to send: the settings were accepted and the breaker is not open. It makes no call: the real tool's check is not known. */
  public async health(): Promise<{ ok: boolean; mode: ConnectorMode }> {
    return { ok: this.breaker.canPass(this.now()), mode: this.options.mode };
  }

  public capabilities(): readonly string[] {
    return ["sendEvents"];
  }

  /** Payload-free record of each call, newest last (CF-11). */
  public diagnostics(): readonly ConnectorDiagnostic[] {
    return this.recentDiagnostics;
  }

  /**
   * Sends one to 100 events in one call. The same key for the same batch lets the tool ignore a repeat.
   * Throws a `ConnectorFailure` with a shared category, so the caller can retry, wait or hold the batch.
   */
  public async sendEvents(
    batch: readonly SecurityEvent[],
    idempotencyKey: string,
    context: { requestIdentifier?: string } = {},
  ): Promise<void> {
    if (batch.length < 1 || batch.length > MAX_BATCH_SIZE) throw new Error(`A call carries 1 to ${MAX_BATCH_SIZE} events`);
    if (!IDEMPOTENCY_KEY.test(idempotencyKey)) throw new Error("The idempotency key must be 8 to 128 letters, digits and hyphens");

    const requestIdentifier = context.requestIdentifier ?? createRequestContext().requestIdentifier;
    const startedAt = Date.now();
    const mapped = batch.map((event) => toWireEvent(event));
    const omittedFieldNames = [...new Set(mapped.flatMap((entry) => entry.omittedFieldNames))];
    let attempts = 0;

    // A call stopped here never leaves the connector, and does not count as a failure of the tool.
    const stopped = this.reasonToStopTheCall();
    if (stopped) {
      this.note(stopped.category, startedAt, attempts, omittedFieldNames, requestIdentifier);
      throw stopped;
    }

    try {
      await retryConnectorCall(
        () => {
          attempts += 1;
          return this.post(mapped.map((entry) => entry.wire), idempotencyKey, requestIdentifier, batch.length);
        },
        {
          retryLimit: this.options.limits.retryLimit,
          backOffMilliseconds: this.options.limits.backOffMilliseconds,
          timeoutMilliseconds: callBudgetMilliseconds(this.options.limits),
          isEligible: isRetriedInsideTheCall,
          jitterRatio: JITTER_RATIO,
        },
      );
      this.breaker.recordSuccess();
      this.failedCallsInARow = 0;
      this.note("success", startedAt, attempts, omittedFieldNames, requestIdentifier);
    } catch (thrown) {
      const failure = asConnectorFailure(thrown);
      this.countFailure(failure.category);
      this.note(failure.category, startedAt, attempts, omittedFieldNames, requestIdentifier);
      throw failure;
    }
  }

  private now(): number {
    return this.options.clock.now().getTime();
  }

  /** Set when the breaker is open or the rate limit is used up; undefined when the call may go. */
  private reasonToStopTheCall(): ConnectorFailure | undefined {
    if (!this.breaker.canPass(this.now())) return new ConnectorFailure("unavailable");
    if (!this.rateLimiter.tryAcquire(this.now())) return new ConnectorFailure("throttled", 1_000);
    return undefined;
  }

  /** Repeated failure of the tool itself opens the breaker. A throttled or refused call does not count. */
  private countFailure(category: SharedErrorCategory): void {
    if (category !== "unavailable" && category !== "timeout") return;
    this.failedCallsInARow += 1;
    if (this.failedCallsInARow >= FAILED_CALLS_BEFORE_BREAKER_OPENS) this.breaker.recordFailure(this.now());
  }

  private note(outcome: string, startedAt: number, attempts: number, omittedFieldNames: string[], requestIdentifier: string): void {
    this.recentDiagnostics.push(createPayloadFreeDiagnostic({
      target: TARGET,
      operation: "sendEvents",
      outcome,
      durationMilliseconds: Date.now() - startedAt,
      retryCount: Math.max(0, attempts - 1),
      omittedFieldNames,
      requestIdentifier,
    }));
    if (this.recentDiagnostics.length > DIAGNOSTICS_KEPT) this.recentDiagnostics.shift();
  }

  /** One try. The reply must be an acknowledgement that covers every event, or the batch is not counted as delivered. */
  private async post(wire: SecurityEvent[], idempotencyKey: string, requestIdentifier: string, sentCount: number): Promise<void> {
    let response: Response;
    try {
      response = await fetch(`${this.options.address}${EVENTS_PATH}`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${this.options.bearer}`,
          "content-type": "application/json",
          "idempotency-key": idempotencyKey,
          "client-request-id": requestIdentifier,
        },
        body: JSON.stringify(wire),
        signal: AbortSignal.timeout(this.options.limits.timeoutMilliseconds),
      });
    } catch (thrown) {
      const timedOut = thrown instanceof Error && (thrown.name === "TimeoutError" || thrown.name === "AbortError");
      throw new ConnectorFailure(timedOut ? "timeout" : "unavailable");
    }

    if (response.status === 202) {
      const accepted = (await readJson(response) as { accepted?: unknown } | undefined)?.accepted;
      // A duplicate acknowledgement (more than sent) is not an error: the events are delivered once.
      if (typeof accepted !== "number" || !Number.isInteger(accepted) || accepted < sentCount) throw new ConnectorFailure("bad_data");
      return;
    }

    const category = categoryOfProblem(await readJson(response), response.status);
    const retryAfter = category === "throttled"
      ? parseRetryAfter(response.headers.get("retry-after") ?? undefined, this.options.limits.backOffMilliseconds)
      : undefined;
    throw new ConnectorFailure(category, retryAfter);
  }
}
