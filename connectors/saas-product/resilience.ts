// How one request to the product survives a bad moment (FR-013, data-model §7): a rate limit before each attempt,
// F-002's retries within one time budget, and a circuit breaker that stops calling a product that keeps failing.
// One instance serves the backend and the jobs, so both see the same breaker and the same allowance.
import { CircuitBreaker } from "../shared/circuit-breaker";
import { retryConnectorCall, withTimeout } from "../shared/retry";
import { TargetRateLimiter, type SharedErrorCategory } from "../shared/types";
import type { SaasSettings } from "./settings";
import { asSaasFailure, saasFailure } from "./vendor-errors";

/** The failures that mean the product is down (data-model §7). Any other reply, `429` too, shows it is answering. */
const PRODUCT_DOWN: readonly SharedErrorCategory[] = ["timeout", "unavailable"];
const RATE_WAIT_STEP_MILLISECONDS = 25;
/** Each retry wait moves by up to this share either way, so callers do not retry in step (data-model §7). */
const RETRY_WAIT_SPREAD = 0.2;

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

  /** Waiting uses only the time the request itself will not need, so a wait never ends in a late call. */
  async function waitForAllowance(deadline: number): Promise<void> {
    const stopWaitingAt = deadline - settings.attemptTimeoutMilliseconds;
    while (!limiter.tryAcquire()) {
      if (Date.now() + RATE_WAIT_STEP_MILLISECONDS >= stopWaitingAt) throw saasFailure("throttled", { isHubLimit: true });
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
          const answer = await retryConnectorCall(async () => {
            if (attempts > 0) retries += 1;
            attempts += 1;
            try {
              await waitForAllowance(deadline);
              // The attempt's time limit starts here, so it measures the product and not the hub's own wait.
              return { value: await withTimeout(attempt, settings.attemptTimeoutMilliseconds) };
            } catch (error) {
              // F-002 retries by category alone, so a failure that ends the call is handed past it as an answer.
              const failure = asSaasFailure(error);
              if (failure.isFinal || failure.isHubLimit) return { endsCall: failure };
              throw error;
            }
          }, {
            retryLimit: settings.retryLimit,
            backOffMilliseconds: settings.backOffMilliseconds,
            timeoutMilliseconds: deadline - Date.now(),
            jitterRatio: RETRY_WAIT_SPREAD,
            // A product that asks for a longer wait than is left gets its answer reported at once, not a timeout.
            throttledWhenRetryAfterExceedsBudget: true,
          });
          if ("endsCall" in answer) throw answer.endsCall;
          breaker.recordSuccess();
          return answer.value;
        } catch (error) {
          const failure = asSaasFailure(error);
          if (PRODUCT_DOWN.includes(failure.category)) breaker.recordFailure();
          else if (!failure.isHubLimit) breaker.recordSuccess();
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
