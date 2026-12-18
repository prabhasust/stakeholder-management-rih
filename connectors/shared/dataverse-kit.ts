// What CON-19 (Dynamics 365) and CON-21 (portal site) have in common because both read the Dataverse Web API (F-039
// FR-010 to FR-014; data-model §7, connector specifications §6 and §7): the numeric limits and the variables that set
// them, what a reply status means in the shared error categories, and how one request survives a bad moment. Each
// connector keeps its own settings, mapping and operations; nothing here knows a field, a class or a table.
import { CircuitBreaker } from "./circuit-breaker";
import { mapTargetStatusToErrorCategory } from "./errors";
import { parseRetryAfter, retryConnectorCall, withTimeout } from "./retry";
import { TargetRateLimiter, type SharedErrorCategory } from "./types";

// ----- limits and the variables that set them -----

export interface DataverseLimits {
  attemptTimeoutMilliseconds: number;
  /** The whole call with its retries and waits. */
  totalBudgetMilliseconds: number;
  retryLimit: number;
  backOffMilliseconds: number;
  breakerFailures: number;
  breakerOpenMilliseconds: number;
  requestsPerSecond: number;
  pageSize: number;
  /** Pages one call reads at most (IA-13). */
  maxPages: number;
}

/** Test-only values (DEC-F039-11), the same as CON-23's simulated ones. */
export const SIMULATED_LIMITS: DataverseLimits = {
  attemptTimeoutMilliseconds: 2_000,
  totalBudgetMilliseconds: 9_000,
  retryLimit: 2,
  backOffMilliseconds: 200,
  breakerFailures: 5,
  breakerOpenMilliseconds: 30_000,
  requestsPerSecond: 10,
  pageSize: 50,
  maxPages: 20,
};

const LIMIT_SUFFIXES: Record<keyof DataverseLimits, string> = {
  attemptTimeoutMilliseconds: "ATTEMPT_TIMEOUT_MILLISECONDS",
  totalBudgetMilliseconds: "TOTAL_BUDGET_MILLISECONDS",
  retryLimit: "RETRY_LIMIT",
  backOffMilliseconds: "BACK_OFF_MILLISECONDS",
  breakerFailures: "BREAKER_FAILURES",
  breakerOpenMilliseconds: "BREAKER_OPEN_MILLISECONDS",
  requestsPerSecond: "RATE_LIMIT",
  pageSize: "PAGE_SIZE",
  maxPages: "MAX_PAGES",
};
const LIMIT_NAMES = Object.keys(LIMIT_SUFFIXES) as Array<keyof DataverseLimits>;

/**
 * The limits from `<prefix>_*` variables. Only simulated mode has default values: elsewhere a value not set stays
 * missing (NaN), which disables the connector.
 */
export function limitsFromVariables(prefix: string, variables: Record<string, string | undefined>, simulated: boolean): DataverseLimits {
  return Object.fromEntries(LIMIT_NAMES.map((name) => {
    const text = variables[`${prefix}_${LIMIT_SUFFIXES[name]}`];
    return [name, text ? Number(text) : simulated ? SIMULATED_LIMITS[name] : Number.NaN];
  })) as unknown as DataverseLimits;
}

/** Every limit a whole number of at least 1. Only the retry limit may be 0: no retries. */
export function hasRequiredLimits(limits: DataverseLimits): boolean {
  return LIMIT_NAMES.every((name) => Number.isInteger(limits[name]) && limits[name] >= (name === "retryLimit" ? 0 : 1));
}

// ----- failures -----

export interface DataverseConnectorFailure {
  category: SharedErrorCategory;
  retryAfterMilliseconds?: number;
  /** F-002's `ruleId`, used for this connector's detail codes, for example `too_many_pages`. */
  ruleId?: string;
  /** Trying again cannot help: no retry inside the call. */
  isFinal?: true;
  /** The hub's own rate limit refused it. The target was not asked, so this says nothing about the target. */
  isHubLimit?: true;
}

/** The only server errors that can succeed later (connector specification §7). */
const PASSING_SERVER_ERRORS: readonly number[] = [502, 503, 504];

export function connectorFailure(category: SharedErrorCategory, detail: Omit<DataverseConnectorFailure, "category"> = {}): DataverseConnectorFailure {
  return { category, ...detail };
}

/** What a reply status means. 500 is final, 429 carries the wait the target asked for. */
export function failureForStatus(status: number, retryAfterHeader: string | string[] | undefined): DataverseConnectorFailure {
  const category = mapTargetStatusToErrorCategory(status);
  if (status >= 500 && !PASSING_SERVER_ERRORS.includes(status)) return connectorFailure(category, { isFinal: true });
  if (category !== "throttled") return connectorFailure(category);
  const header = Array.isArray(retryAfterHeader) ? retryAfterHeader[0] : retryAfterHeader;
  return connectorFailure(category, { retryAfterMilliseconds: parseRetryAfter(header, 0) });
}

export const replyNotContract = (): DataverseConnectorFailure => connectorFailure("bad_data", { ruleId: "reply_not_contract" });

/** Anything thrown that is not one of ours is a fault in reaching the target. */
export function asConnectorFailure(error: unknown): DataverseConnectorFailure {
  const isFailure = typeof error === "object" && error !== null && typeof (error as DataverseConnectorFailure).category === "string";
  return isFailure ? error as DataverseConnectorFailure : connectorFailure("unavailable");
}

// ----- resilience -----

/** The failures that mean the target is down. A `429` from the target counts too (connector specification §6). */
const TARGET_DOWN: readonly SharedErrorCategory[] = ["timeout", "unavailable"];
const RATE_WAIT_STEP_MILLISECONDS = 25;
/** Each retry wait moves by up to this share either way, so callers do not retry in step. */
const RETRY_WAIT_SPREAD = 0.2;

/** One connector operation: its requests share a time budget, and their retries are counted together. */
export interface DataverseOperationRun {
  request<T>(attempt: () => Promise<T>): Promise<T>;
  retries(): number;
}

/** A rate limit before each attempt, F-002's retries within one budget, and a breaker that leaves a failing target alone. */
export function createDataverseResilience(limits: DataverseLimits) {
  const breaker = new CircuitBreaker(limits.breakerOpenMilliseconds, limits.breakerFailures);
  // The limiter reads only `rateLimit`. F-002's factory for it also demands an approved data class, and none is approved here.
  const limiter = new TargetRateLimiter({
    timeoutMilliseconds: limits.totalBudgetMilliseconds,
    retryLimit: limits.retryLimit,
    backOffMilliseconds: limits.backOffMilliseconds,
    circuitBreakerOpenMilliseconds: limits.breakerOpenMilliseconds,
    processingLocation: "Australia",
    approvedDataClasses: [],
    rateLimit: { requests: limits.requestsPerSecond, unit: "second" },
  });

  /** Waiting uses only the time the request itself will not need, so a wait never ends in a late call. */
  async function waitForAllowance(deadline: number): Promise<void> {
    const stopWaitingAt = deadline - limits.attemptTimeoutMilliseconds;
    while (!limiter.tryAcquire()) {
      if (Date.now() + RATE_WAIT_STEP_MILLISECONDS >= stopWaitingAt) throw connectorFailure("throttled", { isHubLimit: true });
      await new Promise((resolve) => setTimeout(resolve, RATE_WAIT_STEP_MILLISECONDS));
    }
  }

  function startOperation(): DataverseOperationRun {
    const deadline = Date.now() + limits.totalBudgetMilliseconds;
    let retries = 0;
    return {
      retries: () => retries,
      async request(attempt) {
        if (!breaker.canPass()) throw connectorFailure("unavailable", { ruleId: "breaker_open" });
        let attempts = 0;
        try {
          const answer = await retryConnectorCall(async () => {
            if (attempts > 0) retries += 1;
            attempts += 1;
            try {
              await waitForAllowance(deadline);
              // The attempt's time limit starts here, so it measures the target and not the hub's own wait.
              return { value: await withTimeout(attempt, limits.attemptTimeoutMilliseconds) };
            } catch (error) {
              // F-002 retries by category alone, so a failure that ends the call is handed past it as an answer.
              const failure = asConnectorFailure(error);
              if (failure.isFinal || failure.isHubLimit) return { endsCall: failure };
              throw error;
            }
          }, {
            retryLimit: limits.retryLimit,
            backOffMilliseconds: limits.backOffMilliseconds,
            timeoutMilliseconds: deadline - Date.now(),
            jitterRatio: RETRY_WAIT_SPREAD,
            // A target that asks for a longer wait than is left gets its answer reported at once, not a timeout.
            throttledWhenRetryAfterExceedsBudget: true,
          });
          if ("endsCall" in answer) throw answer.endsCall;
          breaker.recordSuccess();
          return answer.value;
        } catch (error) {
          const failure = asConnectorFailure(error);
          const targetThrottled = failure.category === "throttled" && !failure.isHubLimit;
          if (TARGET_DOWN.includes(failure.category) || targetThrottled) breaker.recordFailure();
          else if (!failure.isHubLimit) breaker.recordSuccess();
          throw error;
        }
      },
    };
  }

  /** One attempt for a health check: no retry, no waiting for an allowance, and no effect on the breaker. */
  async function probe<T>(attempt: () => Promise<T>): Promise<T> {
    if (!breaker.canPass()) throw connectorFailure("unavailable", { ruleId: "breaker_open" });
    if (!limiter.tryAcquire()) throw connectorFailure("throttled");
    return attempt();
  }

  return {
    startOperation,
    probe,
    circuitState: (): "open" | "closed" => (breaker.canPass() ? "closed" : "open"),
  };
}

export type DataverseResilience = ReturnType<typeof createDataverseResilience>;
