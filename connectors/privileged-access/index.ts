// CON-14: asks the client's privileged access tool (SYS-012) to create, read, list and end elevation requests.
// The hub never approves or denies (FR-003): the connector has no such operation. It makes no access decision:
// it maps, limits, retries and reports (connector-specifications.md).
// Simulated mode only in this build: the tool has no sandbox and live is refused outside a client environment.
import type {
  ApprovalAttempt,
  Clock,
  NewToolRequest,
  PrivilegedAccessPort,
  ToolPage,
  ToolRequest,
} from "../../packages/security-domain/src/ports";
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
  type PrivilegedAccessLimits,
} from "./limits";
import { fromWireAttempt, fromWirePage, fromWireRequest, toWireCreate } from "./mapping";

export { PRIVILEGED_ACCESS_LIMITS } from "./limits";

/** The paths of SIM 5.3 until the client names its product (connector-specifications.md section 3). */
const REQUESTS_PATH = "/pam/requests";
const ATTEMPTS_PATH = "/pam/approval-attempts";
const IDENTIFIER = /^[A-Za-z0-9-]{1,64}$/;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9-]{8,128}$/;
const DIAGNOSTICS_KEPT = 200;
const TARGET = "SYS-012";

export interface PrivilegedAccessOptions {
  /** The address setting `privilegedAccessAddress`. In simulated mode it is the mock run address. */
  address: string;
  /** The key for the tool: a mock token in simulated mode, a key-vault key at the client. Never logged. */
  bearer: string;
  environment: ConnectorEnvironment;
  mode: ConnectorMode;
  limits: PrivilegedAccessLimits;
  /** The connector reads time only from here, so a test can move the breaker period. */
  clock: Clock;
}

interface CallSpec<Result> {
  operation: string;
  method: "GET" | "POST";
  path: string;
  query?: Record<string, string | undefined>;
  body?: unknown;
  idempotencyKey?: string;
  requestIdentifier?: string;
  /** Names of fields the filter dropped, for the diagnostic. */
  omittedFieldNames?: string[];
  /** True when a stored read cursor was sent, so a 400 means the tool refused that cursor (D-CUR-400). */
  sentCursor?: boolean;
  readReply(json: unknown): Result;
}

/** Only these two are tried again inside one call. A throttled reply goes back to the caller with the tool's wait. */
function isRetriedInsideTheCall(category: SharedErrorCategory): boolean {
  return category === "timeout" || category === "unavailable";
}

function categoryOfProblem(body: unknown, status: number): SharedErrorCategory {
  const named = (body as { type?: unknown } | undefined)?.type;
  const isShared = typeof named === "string" && (SHARED_ERROR_CATEGORIES as readonly string[]).includes(named);
  return isShared ? (named as SharedErrorCategory) : mapTargetStatusToErrorCategory(status);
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

/** An identifier from outside is checked before it becomes part of a path. */
function pathIdentifier(value: string): string {
  if (!IDENTIFIER.test(value)) throw new Error("A tool request identifier is letters, digits and hyphens, up to 64");
  return value;
}

export class PrivilegedAccessConnector implements PrivilegedAccessPort {
  private readonly breaker: CircuitBreaker;
  private readonly rateLimiter: TargetRateLimiter;
  private readonly recentDiagnostics: ConnectorDiagnostic[] = [];
  private failedCallsInARow = 0;

  public constructor(private readonly options: PrivilegedAccessOptions) {
    // Each of these refuses before anything is sent: no call is made by a connector that may not be enabled.
    selectConnectorMode(options.environment, options.mode);
    if (options.mode === "sandbox") throw new Error("The privileged access tool has no sandbox: use simulated mode.");
    if (options.limits.processingLocation !== "Australia") {
      throw new Error("The privileged access tool cannot be enabled until its processing location is recorded as Australia.");
    }
    new URL(options.address);
    if (options.bearer.trim() === "") throw new Error("The privileged access connector needs its key.");

    this.breaker = new CircuitBreaker(options.limits.circuitBreakerOpenMilliseconds);
    this.rateLimiter = createTargetRateLimiter({
      ...options.limits,
      processingLocation: "Australia",
      approvedDataClasses: APPROVED_DATA_CLASSES,
      rateLimit: { requests: REQUESTS_PER_SECOND, unit: "second" },
    });
  }

  /** Ready to call: the settings were accepted and the breaker is not open. It makes no call: the real tool's check is not known. */
  public async health(): Promise<{ ok: boolean; mode: ConnectorMode }> {
    return { ok: this.breaker.canPass(this.now()), mode: this.options.mode };
  }

  public capabilities(): readonly string[] {
    return ["createRequest", "readRequest", "listChangedAfter", "endElevation", "listRefusedApprovalAttempts"];
  }

  /** Payload-free record of each call, newest last (CF-11). */
  public diagnostics(): readonly ConnectorDiagnostic[] {
    return this.recentDiagnostics;
  }

  /** `idempotencyKey` is the hub's request id, so a repeated call makes no second request in the tool. */
  public async createRequest(
    request: NewToolRequest,
    idempotencyKey: string,
    context: { requestIdentifier?: string } = {},
  ): Promise<{ toolRequestId: string }> {
    if (!IDEMPOTENCY_KEY.test(idempotencyKey)) throw new Error("The idempotency key must be 8 to 128 letters, digits and hyphens");
    const mapped = toWireCreate(request);
    const created = await this.call({
      operation: "createRequest",
      method: "POST",
      path: REQUESTS_PATH,
      body: mapped.wire,
      idempotencyKey,
      omittedFieldNames: mapped.omittedFieldNames,
      requestIdentifier: context.requestIdentifier,
      readReply: fromWireRequest,
    });
    return { toolRequestId: created.id };
  }

  public readRequest(toolRequestId: string, context: { requestIdentifier?: string } = {}): Promise<ToolRequest> {
    return this.call({
      operation: "readRequest",
      method: "GET",
      path: `${REQUESTS_PATH}/${pathIdentifier(toolRequestId)}`,
      requestIdentifier: context.requestIdentifier,
      readReply: fromWireRequest,
    });
  }

  /** One page of the requests that changed after `cursor` (the tool's own string). Omit it on the first read. */
  public listChangedAfter(
    cursor: string | undefined,
    pageToken?: string,
    context: { requestIdentifier?: string } = {},
  ): Promise<ToolPage<ToolRequest>> {
    return this.call({
      operation: "listChangedAfter",
      method: "GET",
      path: REQUESTS_PATH,
      query: { cursor, pageToken },
      sentCursor: cursor !== undefined,
      requestIdentifier: context.requestIdentifier,
      readReply: (json) => fromWirePage(json, "requests", fromWireRequest, (item) => item.id),
    });
  }

  public async endElevation(toolRequestId: string, context: { requestIdentifier?: string } = {}): Promise<void> {
    const id = pathIdentifier(toolRequestId);
    await this.call({
      operation: "endElevation",
      method: "POST",
      path: `${REQUESTS_PATH}/${id}/end`,
      idempotencyKey: `end-${id}`.slice(0, 128),
      requestIdentifier: context.requestIdentifier,
      readReply: fromWireRequest,
    });
  }

  /** Proposed (P-16): the approval attempts the tool refused, after `cursor`. */
  public listRefusedApprovalAttempts(
    cursor: string | undefined,
    pageToken?: string,
    context: { requestIdentifier?: string } = {},
  ): Promise<ToolPage<ApprovalAttempt>> {
    return this.call({
      operation: "listRefusedApprovalAttempts",
      method: "GET",
      path: ATTEMPTS_PATH,
      query: { cursor, pageToken },
      sentCursor: cursor !== undefined,
      requestIdentifier: context.requestIdentifier,
      readReply: (json) => fromWirePage(json, "attempts", fromWireAttempt, (item) => item.attemptId),
    });
  }

  private now(): number {
    return this.options.clock.now().getTime();
  }

  /**
   * One operation: stop early if the breaker is open or the rate limit is used up, try the call with retries for
   * time-outs and outages, and report the outcome. Throws a `ConnectorFailure` with a shared category.
   */
  private async call<Result>(spec: CallSpec<Result>): Promise<Result> {
    const requestIdentifier = spec.requestIdentifier ?? createRequestContext().requestIdentifier;
    const startedAt = Date.now();
    const omittedFieldNames = spec.omittedFieldNames ?? [];
    let attempts = 0;

    // A call stopped here never leaves the connector, and does not count as a failure of the tool.
    const stopped = this.reasonToStopTheCall();
    if (stopped) {
      this.note(spec.operation, stopped.category, startedAt, attempts, omittedFieldNames, requestIdentifier);
      throw stopped;
    }

    try {
      const result = await retryConnectorCall(
        () => {
          attempts += 1;
          return this.send(spec, requestIdentifier);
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
      this.note(spec.operation, "success", startedAt, attempts, omittedFieldNames, requestIdentifier);
      return result;
    } catch (thrown) {
      const failure = asConnectorFailure(thrown);
      this.countFailure(failure.category);
      this.note(spec.operation, failure.category, startedAt, attempts, omittedFieldNames, requestIdentifier);
      throw failure;
    }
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

  private note(operation: string, outcome: string, startedAt: number, attempts: number, omittedFieldNames: string[], requestIdentifier: string): void {
    this.recentDiagnostics.push(createPayloadFreeDiagnostic({
      target: TARGET,
      operation,
      outcome,
      durationMilliseconds: Date.now() - startedAt,
      retryCount: Math.max(0, attempts - 1),
      omittedFieldNames,
      requestIdentifier,
    }));
    if (this.recentDiagnostics.length > DIAGNOSTICS_KEPT) this.recentDiagnostics.shift();
  }

  /** One try. A reply the hub cannot read as the contract declares is bad data, never a partial result. */
  private async send<Result>(spec: CallSpec<Result>, requestIdentifier: string): Promise<Result> {
    const url = new URL(`${this.options.address}${spec.path}`);
    for (const [name, value] of Object.entries(spec.query ?? {})) {
      if (value !== undefined) url.searchParams.set(name, value);
    }
    const headers: Record<string, string> = {
      authorization: `Bearer ${this.options.bearer}`,
      "client-request-id": requestIdentifier,
    };
    if (spec.body !== undefined) headers["content-type"] = "application/json";
    if (spec.idempotencyKey !== undefined) headers["idempotency-key"] = spec.idempotencyKey;

    let response: Response;
    try {
      response = await fetch(url, {
        method: spec.method,
        headers,
        body: spec.body === undefined ? undefined : JSON.stringify(spec.body),
        signal: AbortSignal.timeout(this.options.limits.timeoutMilliseconds),
      });
    } catch (thrown) {
      const timedOut = thrown instanceof Error && (thrown.name === "TimeoutError" || thrown.name === "AbortError");
      throw new ConnectorFailure(timedOut ? "timeout" : "unavailable");
    }

    if (response.status === 200 || response.status === 201) return spec.readReply(await readJson(response));

    const category = categoryOfProblem(await readJson(response), response.status);
    const retryAfter = category === "throttled"
      ? parseRetryAfter(response.headers.get("retry-after") ?? undefined, this.options.limits.backOffMilliseconds)
      : undefined;
    // A 400 to a stored cursor means the tool refuses that cursor, not that the tool is faulty (D-CUR-400).
    throw new ConnectorFailure(category, retryAfter, response.status === 400 && spec.sentCursor === true);
  }
}
