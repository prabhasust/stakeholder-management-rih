// The framework rules one Graph connector applies to every request it sends (F-033 FR-036, FR-037, FR-039, FR-042,
// NFR-INT-03, NFR-PERF-10; DEC-F017-05): the per-user request limiter first, then the breaker, then the attempts, each cut
// off at the attempt limit and repeated only for a throttled, unavailable or timed-out answer, never sooner than
// `Retry-After`. The same rules run in CON-02 (written out in its own file); CON-06 and CON-07 share this one.
// It holds counts and the breaker state only: never a token, a path, a page, a row or a cell.
import { CircuitBreaker, type CircuitBreakerState } from "./circuit-breaker";
import { createPerUserRateLimiter, type PerUserRateLimiter } from "./rate-limiter";
import { retryConnectorCall } from "./retry";
import type { SharedErrorCategory, TargetLimits } from "./types";

/** Time limits and retries shared with the other Graph connectors (DEC-F007-08, DEC-F017-05). */
export const GRAPH_CONNECTOR_LIMITS = {
  /** One attempt is cut off here: below the mock's 10-second slow mode, so `slow` is a time-out. */
  attemptTimeoutMilliseconds: 8_000,
  /** One call, its retries included. */
  callBudgetMilliseconds: 30_000,
  retryLimit: 2,
  /** The first wait before a retry; it doubles each time, and is never shorter than `Retry-After`. */
  backOffMilliseconds: 500,
  breakerFailureThreshold: 5,
  breakerOpenMilliseconds: 30_000,
} as const;

export type GraphConnectorLimits = { -readonly [Name in keyof typeof GRAPH_CONNECTOR_LIMITS]: number };

/**
 * The per-user request limit. **Test-only**: neither SYS-021 nor SYS-022 has a recorded request limit, so this value only
 * proves the limiter works; the headroom against a real limit is F-036's.
 */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

/**
 * Lowers the limits for a test so a fault test takes milliseconds, never seconds. A value above the approved one is
 * ignored, so a setting can make a connector quicker to give up but never slower.
 */
export function limitsWithLowerValues(lowered: Partial<GraphConnectorLimits> | undefined): GraphConnectorLimits {
  const limits: GraphConnectorLimits = { ...GRAPH_CONNECTOR_LIMITS };
  for (const name of Object.keys(limits) as Array<keyof GraphConnectorLimits>) {
    const asked = lowered?.[name];
    if (typeof asked === "number" && Number.isFinite(asked) && asked >= 0 && asked < limits[name]) limits[name] = asked;
  }
  return limits;
}

/** What a connector call notes while it runs: the retries it made. */
export interface RetryNotes { retryCount: number }

/** The category of a thrown connector failure, or undefined for anything else. */
type CategoryOf = (error: unknown) => string | undefined;

export class CallGuard {
  /** One breaker for the service: it is Graph that is down, not one user's calls. */
  private readonly breaker: CircuitBreaker;
  /** One window per user, at half the configured limit; it holds counts only. */
  private readonly limiter: PerUserRateLimiter;

  public constructor(
    private readonly limits: GraphConnectorLimits,
    requestLimit: TargetLimits["rateLimit"],
    processingLocation: "Australia",
    /** The classes the service may carry; the shared limiter will not be built without them. */
    approvedDataClasses: readonly string[],
    private readonly categoryOf: CategoryOf,
  ) {
    this.breaker = new CircuitBreaker(Math.max(1, limits.breakerOpenMilliseconds), Math.max(1, limits.breakerFailureThreshold));
    this.limiter = createPerUserRateLimiter({
      timeoutMilliseconds: limits.attemptTimeoutMilliseconds,
      retryLimit: limits.retryLimit,
      backOffMilliseconds: Math.max(1, limits.backOffMilliseconds),
      circuitBreakerOpenMilliseconds: limits.breakerOpenMilliseconds,
      processingLocation,
      approvedDataClasses: [...approvedDataClasses],
      rateLimit: requestLimit,
    });
  }

  /** Counts one request for the user; the wait until their next window when over the limit, otherwise undefined. */
  public overLimitWait(user: string): number | undefined {
    const acquired = this.limiter.tryAcquire(user);
    return acquired.allowed ? undefined : acquired.waitMilliseconds;
  }

  /** Whether the breaker lets a call through now (a breaker whose open period has ended closes here). */
  public canPass(): boolean {
    return this.breaker.canPass();
  }

  public state(): CircuitBreakerState {
    return this.breaker.getState();
  }

  /** Counts per user, keyed by user reference (T-STL-01: what the connector holds between calls). */
  public limiterCounts(): Record<string, number> {
    return Object.fromEntries(this.limiter.usageReport().map((usage) => [usage.user, usage.requestsInWindow]));
  }

  /**
   * Runs the attempts of one request. While the breaker is open it throws `onOpen` at once. The breaker counts a request that
   * ended unavailable or timed out; any other answer but throttled resets it. Nothing is queued or kept for later.
   * `isEligible` narrows what is repeated: a write repeats only when throttled, because a throttled request was not
   * processed, while a timed-out write may have been (a repeat could make a second item).
   */
  public async guarded<T>(attempt: () => Promise<T>, notes: RetryNotes, onOpen: () => unknown, isEligible?: (category: SharedErrorCategory) => boolean): Promise<T> {
    if (!this.breaker.canPass()) throw onOpen();
    let attempts = 0;
    try {
      const value = await retryConnectorCall(() => { attempts += 1; return attempt(); }, {
        retryLimit: this.limits.retryLimit,
        backOffMilliseconds: Math.max(1, this.limits.backOffMilliseconds),
        timeoutMilliseconds: this.limits.callBudgetMilliseconds,
        attemptTimeoutMilliseconds: this.limits.attemptTimeoutMilliseconds,
        isEligible,
        jitter: true,
        throttledWhenRetryAfterExceedsBudget: true,
      });
      this.breaker.recordSuccess();
      return value;
    } catch (error) {
      const category = this.categoryOf(error);
      if (category === "unavailable" || category === "timeout") this.breaker.recordFailure();
      else if (category !== "throttled") this.breaker.recordSuccess();
      throw error;
    } finally {
      notes.retryCount += Math.max(0, attempts - 1);
    }
  }
}
