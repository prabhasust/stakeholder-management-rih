// Shared connector types for FR-001 to FR-006.

/** Shared caller-facing error categories for every connector. */
export type SharedErrorCategory =
  | "unauthorised"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "throttled"
  | "unavailable"
  | "timeout"
  | "bad_data"
  | "duplicate"
  // F-006: the hub's own access rules refused the call (a role, action, scope, sensitivity or field rule), as
  // distinct from the store's "forbidden"; and the access log could not be written, so the request is not served.
  | "not_allowed"
  | "log_unavailable"
  // F-022: a business rule refused the change (a 409 with a reason). It is a decision, not a fault, so it is never retried.
  | "refused";

/** The environment context used to choose a connector mode. */
export type ConnectorEnvironment = "developer" | "simulation" | "sandbox" | "client";

/** Connector mode that determines the target implementation. */
export type ConnectorMode = "simulated" | "sandbox" | "live";

/** Identity of a signed-in caller or an approved service identity. */
export interface ConnectorIdentity {
  kind: "signed-in" | "service";
  reference: string;
}

/** Payload-free context for one connector call. */
export interface ConnectorCall {
  operation: string;
  identity: ConnectorIdentity;
  requestIdentifier: string;
  correlationIdentifier?: string;
  dataClasses: string[];
  attemptCount: number;
  processingLocation?: "Australia";
  targetApprovedDataClasses?: string[];
}

/** Required values supplied by a D11 connector specification or approved catalogue fixture. */
export interface TargetLimits {
  timeoutMilliseconds: number;
  retryLimit: number;
  backOffMilliseconds: number;
  circuitBreakerOpenMilliseconds: number;
  processingLocation: "Australia";
  approvedDataClasses: string[];
  rateLimit: {
    requests: number;
    unit: "second" | "minute" | "hour";
  };
}

/** Validates target limits before connector behavior claims to be verified. */
export function validateTargetLimits(limits: TargetLimits): string[] {
  const missing: string[] = [];
  if (!limits.timeoutMilliseconds || limits.timeoutMilliseconds <= 0) {
    missing.push("Time-out");
  }
  if (limits.retryLimit === undefined || limits.retryLimit < 0) {
    missing.push("Retries and back-off");
  }
  if (!limits.backOffMilliseconds || limits.backOffMilliseconds <= 0) {
    missing.push("Retries and back-off");
  }
  if (!limits.circuitBreakerOpenMilliseconds || limits.circuitBreakerOpenMilliseconds <= 0) {
    missing.push("Circuit breaker");
  }
  if (limits.processingLocation !== "Australia") {
    missing.push("processing location");
  }
  if (!limits.rateLimit
    || !Number.isInteger(limits.rateLimit.requests)
    || limits.rateLimit.requests <= 0
    || !["second", "minute", "hour"].includes(limits.rateLimit.unit)) {
    missing.push("Rate limit");
  }
  if (!limits.approvedDataClasses || limits.approvedDataClasses.length === 0) {
    missing.push("Approved data classes");
  }
  return missing;
}

export interface TargetRateLimitState {
  requestCount: number;
  windowStartedAt: number;
}

/** Enforces a target rate limit without a target-specific default. */
export class TargetRateLimiter {
  private requestCount = 0;
  private windowStartedAt = 0;

  // Only `rateLimit` is read. Full limits (F-041) and a bare rate limit (F-040 createRequestRateLimiter) are both accepted.
  public constructor(private readonly limits: TargetLimits | Pick<TargetLimits, "rateLimit">) {}

  public tryAcquire(nowMilliseconds = Date.now(), unitMilliseconds = this.unitMilliseconds): boolean {
    if (nowMilliseconds - this.windowStartedAt >= unitMilliseconds) {
      this.requestCount = 0;
      this.windowStartedAt = nowMilliseconds;
    }
    if (this.requestCount >= this.limits.rateLimit.requests) return false;
    this.requestCount += 1;
    return true;
  }

  private get unitMilliseconds(): number {
    if (this.limits.rateLimit.unit === "second") return 1000;
    if (this.limits.rateLimit.unit === "minute") return 60 * 1000;
    return 60 * 60 * 1000;
  }
}

/**
 * The same fixed window with no data classes, for a target that has none approved yet (F-040 NFR-002): a request
 * limit must hold even while nothing may be sent, and no placeholder class is ever invented to satisfy a check.
 */
export function createRequestRateLimiter(rateLimit: TargetLimits["rateLimit"]): TargetRateLimiter {
  if (!Number.isInteger(rateLimit.requests) || rateLimit.requests <= 0 || !["second", "minute", "hour"].includes(rateLimit.unit)) {
    throw new Error("The request limit needs a positive whole number of requests per second, minute or hour");
  }
  return new TargetRateLimiter({ rateLimit });
}

/** Creates a limiter only after target limits are verified. */
export function createTargetRateLimiter(limits: TargetLimits): TargetRateLimiter {
  if (validateTargetLimits(limits).length > 0) {
    throw new Error("Target rate limit and target limits are missing");
  }
  return new TargetRateLimiter(limits);
}
