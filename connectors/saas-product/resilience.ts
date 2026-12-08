// How one request to the product survives a bad moment (FR-013, data-model §7): a rate limit before each attempt,
// F-002's retries within one time budget, and a circuit breaker that stops calling a product that keeps failing.
// One instance serves the backend and the jobs, so both see the same breaker and the same allowance.
import { CircuitBreaker } from "../shared/circuit-breaker";
import { retryConnectorCall } from "../shared/retry";
import { TargetRateLimiter, type SharedErrorCategory } from "../shared/types";
import type { SaasSettings } from "./settings";
import { asSaasFailure, saasFailure } from "./vendor-errors";

/** The failures that mean the product could not do its work. Any other reply shows it is there and answering. */
const PRODUCT_NOT_COPING: readonly SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];
const RATE_WAIT_STEP_MILLISECONDS = 25;

/** One connector operation: its requests share a time budget, and their retries are counted together. */
export interface SaasOperationRun {
  request<T>(attempt: () => Promise<T>): Promise<T>;
  retries(): number;
}

export function createSaasResilience(settings: SaasSettings) {
  const breaker = new CircuitBreaker(settings.breakerOpenMilliseconds, settings.breakerFailures);
  // The limiter reads only `rateLimit`. F-002's factory for it also demands an approved data class, and SYS-017 has none.
  const limiter = new TargetRateLimiter({
    timeoutMilliseconds: settings.totalBudgetMilliseconds,
    retryLimit: settings.retryLimit,
    backOffMilliseconds: settings.backOffMilliseconds,
    circuitBreakerOpenMilliseconds: settings.breakerOpenMilliseconds,
    processingLocation: "Australia",
    approvedDataClasses: [],
    rateLimit: { requests: settings.requestsPerSecond, unit: "second" },
  });

  async function waitForAllowance(deadline: number): Promise<void> {
    while (!limiter.tryAcquire()) {
      if (Date.now() + RATE_WAIT_STEP_MILLISECONDS >= deadline) throw saasFailure("throttled");
      await new Promise((resolve) => setTimeout(resolve, RATE_WAIT_STEP_MILLISECONDS));
    }
  }

  function startOperation(): SaasOperationRun {
    const deadline = Date.now() + settings.totalBudgetMilliseconds;
    let retries = 0;
    return {
      retries: () => retries,
      async request(attempt) {
        if (!breaker.canPass()) throw saasFailure("unavailable", { ruleId: "breaker_open" });
        let attempts = 0;
        try {
          const value = await retryConnectorCall(async () => {
            if (attempts > 0) retries += 1;
            attempts += 1;
            await waitForAllowance(deadline);
            return attempt();
          }, {
            retryLimit: settings.retryLimit,
            backOffMilliseconds: settings.backOffMilliseconds,
            timeoutMilliseconds: deadline - Date.now(),
            attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
            jitter: true,
            // A product that asks for a longer wait than is left gets its answer reported at once, not a timeout.
            throttledWhenRetryAfterExceedsBudget: true,
          });
          breaker.recordSuccess();
          return value;
        } catch (error) {
          if (PRODUCT_NOT_COPING.includes(asSaasFailure(error).category)) breaker.recordFailure();
          else breaker.recordSuccess();
          throw error;
        }
      },
    };
  }

  /** One attempt for a health check: no retry, no waiting for an allowance, and no effect on the breaker. */
  async function probe<T>(attempt: () => Promise<T>): Promise<T> {
    if (!breaker.canPass()) throw saasFailure("unavailable", { ruleId: "breaker_open" });
    if (!limiter.tryAcquire()) throw saasFailure("throttled");
    return attempt();
  }

  return {
    startOperation,
    probe,
    circuitState: (): "open" | "closed" => (breaker.canPass() ? "closed" : "open"),
  };
}

export type SaasResilience = ReturnType<typeof createSaasResilience>;
