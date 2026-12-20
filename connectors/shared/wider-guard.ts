// The framework rules the three wider-backend connectors apply to every request they send (F-042 FR-014, FR-021, NFR-INT-03,
// NFR-AVL-11, NFR-PERF-10; DEC-F042-08): the per-user request limiter first, then the breaker, then the attempts, each cut off at
// the attempt limit and repeated only for a throttled, unavailable or timed-out answer, never sooner than `Retry-After`. It is built
// on F-002's `retryConnectorCall`, `CircuitBreaker` and `createRequestRateLimiter`. It holds counts and the breaker state only:
// never a token, a path, a row or a reply. One guard serves one connector, so a target that is down is down for every user.
//
// Why not `createPerUserRateLimiter`: that one refuses to be built without an approved data class, and these three targets have
// none until a person records one (OI-01). A request limit must hold even while nothing may be sent (F-040 NFR-002).
import { CircuitBreaker } from "./circuit-breaker";
import { retryConnectorCall } from "./retry";
import { createFailureResult, type ConnectorFailureResult } from "./result";
import { createRequestRateLimiter, type SharedErrorCategory, type TargetLimits, type TargetRateLimiter } from "./types";
import type { CallLimits, WiderResponse } from "./wider-backend";

/** The approved limits (DEC-F042-08). A test may only lower them. */
export const WIDER_LIMITS = {
  /** One attempt is cut off here: below the mocks' 10-second slow mode, so `slow` is a time-out. */
  attemptTimeoutMilliseconds: 8_000,
  /** One call, its retries included. */
  callBudgetMilliseconds: 30_000,
  retryLimit: 2,
  /** The first wait before a retry; it doubles each time and is never shorter than `Retry-After`. */
  backOffMilliseconds: 500,
  breakerFailureThreshold: 5,
  breakerOpenMilliseconds: 30_000,
} as const;

export type WiderLimits = { -readonly [Name in keyof typeof WIDER_LIMITS]: number };

/**
 * The per-user request limit in simulated mode. **Test-only value**: none of the three targets has a recorded request limit, so this
 * only proves the limiter works (as CON-08's value does). A user gets half of it. Outside simulated mode a limit must be given.
 */
export const SIMULATION_ONLY_REQUEST_LIMIT: TargetLimits["rateLimit"] = { requests: 1000, unit: "second" };

const UNIT_MILLISECONDS = { second: 1000, minute: 60_000, hour: 3_600_000 } as const;

/** What a factory passes down to lower the limits: a value above the approved one is ignored, so a setting can only make a connector give up sooner. */
export interface WiderGuardOptions {
  lowerLimits?: Partial<WiderLimits>;
  requestLimit?: TargetLimits["rateLimit"];
}

export function widerLimitsWithLowerValues(lowered: Partial<WiderLimits> | undefined): WiderLimits {
  const limits: WiderLimits = { ...WIDER_LIMITS };
  for (const name of Object.keys(limits) as Array<keyof WiderLimits>) {
    const asked = lowered?.[name];
    if (typeof asked === "number" && Number.isFinite(asked) && asked >= 0 && asked < limits[name]) limits[name] = asked;
  }
  return limits;
}

/** What one guarded call gives back: the last response (even a refusal of the target) or the guard's own failure. */
export type GuardedOutcome =
  | { ok: true; response: WiderResponse; retryCount: number }
  | { ok: false; failure: ConnectorFailureResult };

/** How a connector reads a response: the failure it stands for, or undefined for the success status. */
export type FailureOf = (response: WiderResponse) => { category: SharedErrorCategory; retryAfterMilliseconds?: number } | undefined;

export interface WiderGuard {
  /**
   * Counts the request against the user's window, asks the breaker, then sends. `send` is given the time one attempt may take.
   * The guard never queues a request: over the limit or an open breaker is an answer, with no request sent.
   */
  run(input: { operation: string; user: string; startedAt: number; callLimits?: CallLimits; failureOf: FailureOf; send: (attemptTimeoutMilliseconds: number) => Promise<WiderResponse> }): Promise<GuardedOutcome>;
  /** Counts per user for the current window and the breaker state: what the guard holds between calls (T-STL-01). */
  held(): { breaker: "closed" | "open"; requestsByUser: Record<string, number> };
  /** Whether the breaker is open now (an open period that has ended closes it here). Makes no request. */
  isOpen(): boolean;
}

interface UserWindow { limiter: TargetRateLimiter; startedAt: number; granted: number }

export function createWiderGuard(options: WiderGuardOptions = {}): WiderGuard {
  const limits = widerLimitsWithLowerValues(options.lowerLimits);
  const configured = options.requestLimit ?? SIMULATION_ONLY_REQUEST_LIMIT;
  if (!Number.isInteger(configured.requests) || configured.requests < 2) throw new Error("The request limit must be at least 2, so half of it is at least one request.");
  const halved = { requests: Math.floor(configured.requests / 2), unit: configured.unit };
  const unit = UNIT_MILLISECONDS[configured.unit];
  const breaker = new CircuitBreaker(Math.max(1, limits.breakerOpenMilliseconds), Math.max(1, limits.breakerFailureThreshold));
  const windows = new Map<string, UserWindow>();

  /** The wait until the user's next window when they are over the limit, otherwise undefined. */
  function overLimitWait(user: string, now: number): number | undefined {
    let window = windows.get(user);
    if (!window) {
      window = { limiter: createRequestRateLimiter(halved), startedAt: now, granted: 0 };
      windows.set(user, window);
    }
    if (now - window.startedAt >= unit) { window.startedAt = now; window.granted = 0; }
    if (!window.limiter.tryAcquire(now, unit)) return Math.max(1, window.startedAt + unit - now);
    window.granted += 1;
    return undefined;
  }

  const fail = (input: { operation: string; startedAt: number }, details: { category: SharedErrorCategory; ruleId?: string; retryAfterMilliseconds?: number; retryCount?: number }): GuardedOutcome =>
    ({ ok: false, failure: createFailureResult({ operation: input.operation, durationMilliseconds: Date.now() - input.startedAt, retryCount: details.retryCount ?? 0, ...details }) });

  return {
    async run(input) {
      const wait = overLimitWait(input.user, Date.now());
      if (wait !== undefined) return fail(input, { category: "throttled", retryAfterMilliseconds: wait });
      if (!breaker.canPass()) return fail(input, { category: "unavailable", ruleId: "BREAKER-OPEN" });

      // A caller may only tighten: fewer attempts, a shorter attempt.
      const attemptTimeout = Math.max(1, Math.floor(Math.min(limits.attemptTimeoutMilliseconds, input.callLimits?.timeoutMilliseconds ?? Infinity)));
      const retryLimit = Math.min(limits.retryLimit, Math.max(0, (input.callLimits?.maxAttempts ?? Infinity) - 1));
      let attempts = 0;
      const notes = () => Math.max(0, attempts - 1);

      /** One breaker failure per call, after its retries; the call that opens the breaker carries BREAKER-OPENED. */
      const failed = (category: SharedErrorCategory, retryAfterMilliseconds?: number): GuardedOutcome => {
        let ruleId: string | undefined;
        if (category === "unavailable" || category === "timeout") {
          breaker.recordFailure();
          if (breaker.getState() === "open") ruleId = "BREAKER-OPENED";
        } else if (category !== "throttled") breaker.recordSuccess();
        return fail(input, { category, ruleId, retryAfterMilliseconds, retryCount: notes() });
      };

      try {
        const response = await retryConnectorCall(async () => {
          attempts += 1;
          const reply = await input.send(attemptTimeout);
          const found = input.failureOf(reply);
          // Only a throttled, unavailable or timed-out answer is repeated; every other answer is the connector's to read.
          if (found && ["throttled", "unavailable", "timeout"].includes(found.category)) throw { category: found.category, retryAfterMilliseconds: found.retryAfterMilliseconds };
          return reply;
        }, {
          retryLimit, backOffMilliseconds: Math.max(1, limits.backOffMilliseconds), timeoutMilliseconds: limits.callBudgetMilliseconds,
          attemptTimeoutMilliseconds: attemptTimeout, jitter: true, throttledWhenRetryAfterExceedsBudget: true,
        });
        // The answer is not a transport failure: the target is up, whatever it said.
        if (input.failureOf(response)?.category !== "throttled") breaker.recordSuccess();
        return { ok: true, response, retryCount: notes() };
      } catch (error) {
        const thrown = error as { category?: SharedErrorCategory; retryAfterMilliseconds?: number };
        if (thrown?.category === undefined) return failed("unavailable");
        return failed(thrown.category, thrown.retryAfterMilliseconds);
      }
    },
    isOpen: () => !breaker.canPass(),
    held: () => ({ breaker: breaker.getState(), requestsByUser: Object.fromEntries([...windows].map(([user, window]) => [user, window.granted])) }),
  };
}
