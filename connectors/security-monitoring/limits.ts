// CON-13 limits (connector-specifications.md section 6; research R-16). All are Proposals until the client
// names its product. A test may pass its own values for the first five.

export interface SecurityMonitoringLimits {
  timeoutMilliseconds: number;
  retryLimit: number;
  backOffMilliseconds: number;
  /** How long the connector stops calling after repeated failure. */
  circuitBreakerOpenMilliseconds: number;
  /** Where the tool processes events. Enabling is refused until this says "Australia" (NFR-003). */
  processingLocation: string;
}

export const SECURITY_MONITORING_LIMITS: SecurityMonitoringLimits = {
  timeoutMilliseconds: 5_000,
  retryLimit: 3,
  backOffMilliseconds: 500,
  circuitBreakerOpenMilliseconds: 30_000,
  processingLocation: "client to confirm",
};

/** 10 requests per second (R-16). */
export const REQUESTS_PER_SECOND = 10;

/** After this many calls in a row fail (after their own retries), the breaker opens (SIM-CON-05, test T038). */
export const FAILED_CALLS_BEFORE_BREAKER_OPENS = 3;

/** ASSUMPTION: the sources say "with jitter" and give no size, so each wait may vary by up to a fifth either way. */
export const JITTER_RATIO = 0.2;

/** The only data class CON-13 may send on this branch (connector-specifications.md section 5). */
export const APPROVED_DATA_CLASSES = ["security"];

/**
 * The time one call may take in all: the time-out for each try, plus the longest waits between tries.
 * The shared retry helper takes one total, so each try also carries its own time-out.
 */
export function callBudgetMilliseconds(limits: SecurityMonitoringLimits): number {
  let longestWaits = 0;
  for (let retry = 1; retry <= limits.retryLimit; retry += 1) {
    longestWaits += limits.backOffMilliseconds * 2 ** retry * (1 + JITTER_RATIO);
  }
  return Math.ceil(limits.timeoutMilliseconds * (limits.retryLimit + 1) + longestWaits);
}
