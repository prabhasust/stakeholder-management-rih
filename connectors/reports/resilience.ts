// CON-10: what happens around one call when the reporting service has a bad moment (DEC-F027-06; connector
// specification §6; FR-026): the user's request limit, one retry inside the view's time, and a breaker that stops
// calling a service that keeps failing. One instance serves every user, so all share the breaker; each has an
// allowance of their own, and running out of it never counts against the service.
import { CircuitBreaker } from "../shared/circuit-breaker";
import { createPerUserRateLimiter } from "../shared/rate-limiter";
import { isEligibleRetryCategory, parseRetryAfter, retryConnectorCall } from "../shared/retry";
import type { SharedErrorCategory } from "../shared/types";
import type { PowerBiResponse } from "./powerbi-client";
import type { ReportsSettings } from "./settings";
import { vendorFailureOf } from "./vendor-errors";

/** The failures that mean the service is not coping. A refusal such as 404 shows it is answering. */
const COUNTED_BY_BREAKER: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];

/** What came of one call. `retryCount` is how many second tries were made. */
export type Sent =
  | { kind: "answered"; response: PowerBiResponse; retryCount: number }
  | { kind: "limited"; waitMilliseconds: number; retryCount: number }
  | { kind: "breaker_open"; retryCount: number };

export function createResilience(settings: ReportsSettings, clock: () => number = Date.now) {
  const breaker = new CircuitBreaker(settings.breakerOpenMilliseconds, settings.breakerFailureThreshold);
  const limiter = createPerUserRateLimiter({
    timeoutMilliseconds: settings.viewBudgetMilliseconds,
    retryLimit: settings.retryLimit,
    backOffMilliseconds: settings.backOffMilliseconds,
    circuitBreakerOpenMilliseconds: settings.breakerOpenMilliseconds,
    processingLocation: "Australia",
    approvedDataClasses: [...settings.approvedDataClasses],
    rateLimit: settings.requestLimit,
  });
  const longestBackOff = settings.backOffMilliseconds * (1 + settings.jitterRatio);

  /** A second try starts only when a whole attempt still fits after the wait before it. */
  const fitsAnotherAttempt = (startedAt: number, askedWait: number) =>
    Date.now() - startedAt + Math.max(longestBackOff, askedWait) + settings.attemptTimeoutMilliseconds <= settings.viewBudgetMilliseconds;

  return async function send(user: string, attempt: () => Promise<PowerBiResponse>): Promise<Sent> {
    if (!breaker.canPass(clock())) return { kind: "breaker_open", retryCount: 0 };

    const startedAt = Date.now();
    let attempts = 0;
    let askedWait = 0;
    let response: PowerBiResponse | undefined;
    let limitWait: number | undefined;
    try {
      await retryConnectorCall(async () => {
        const permit = limiter.tryAcquire(user, clock());
        if (!permit.allowed) {
          limitWait = permit.waitMilliseconds;
          return;
        }
        attempts += 1;
        response = await attempt();
        const failure = vendorFailureOf(response);
        if (!failure?.retried) return;
        askedWait = failure.retryAfter === undefined ? 0 : parseRetryAfter(failure.retryAfter, 0);
        throw { category: failure.category, retryAfterMilliseconds: askedWait };
      }, {
        retryLimit: settings.retryLimit,
        // F-002 doubles the base for the first wait, so half of it gives the first wait of the settings.
        backOffMilliseconds: settings.backOffMilliseconds / 2,
        jitterRatio: settings.jitterRatio,
        timeoutMilliseconds: settings.viewBudgetMilliseconds,
        isEligible: (category) => isEligibleRetryCategory(category) && fitsAnotherAttempt(startedAt, askedWait),
      });
    } catch (error) {
      // The failed response is kept and judged by the caller; anything thrown before there was one is not expected.
      if (response === undefined) throw error;
    }

    const retryCount = Math.max(attempts - 1, 0);
    if (limitWait !== undefined) return { kind: "limited", waitMilliseconds: limitWait, retryCount };
    const failure = vendorFailureOf(response!);
    if (failure === undefined) breaker.recordSuccess();
    else if (COUNTED_BY_BREAKER.includes(failure.category)) breaker.recordFailure(clock());
    return { kind: "answered", response: response!, retryCount };
  };
}
