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
  | "duplicate";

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

  public constructor(private readonly limits: TargetLimits) {}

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

/** Creates a limiter only after target limits are verified. */
export function createTargetRateLimiter(limits: TargetLimits): TargetRateLimiter {
  if (validateTargetLimits(limits).length > 0) {
    throw new Error("Target rate limit and target limits are missing");
  }
  return new TargetRateLimiter(limits);
}
