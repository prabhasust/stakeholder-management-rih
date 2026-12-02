// CON-12 limits (connector-specifications.md section 6; research R-16). The first five are Proposals until the client
// confirms them. A test may pass its own values.
import { DEFAULT_MONTHLY_LABEL_CALL_CAP } from "../../packages/security-domain/src/labels/label-mapping";
import type { ConnectorMode } from "../shared/types";

export interface AuditLabelsLimits {
  timeoutMilliseconds: number;
  retryLimit: number;
  backOffMilliseconds: number;
  /** How long the connector stops calling after repeated failure. */
  circuitBreakerOpenMilliseconds: number;
  /** Where the tool processes data. Enabling is refused until this says "Australia" (NFR-003). */
  processingLocation: string;
  /**
   * The setting `monthlyLabelCallCap` (OD-3 decision 4): the most calls to the metered assign operation in one calendar
   * month. When the month's count reaches it the connector refuses further assign calls before calling. Absent means the default.
   */
  monthlyLabelCallCap?: number;
}

export const AUDIT_LABELS_LIMITS: AuditLabelsLimits = {
  timeoutMilliseconds: 5_000,
  retryLimit: 3,
  backOffMilliseconds: 500,
  circuitBreakerOpenMilliseconds: 30_000,
  processingLocation: "client to confirm",
  monthlyLabelCallCap: DEFAULT_MONTHLY_LABEL_CALL_CAP,
};

/** 10 requests per second (R-16). */
export const REQUESTS_PER_SECOND = 10;

/** After this many calls in a row fail (after their own retries), the breaker opens (SIM-CON-05, test T038). */
export const FAILED_CALLS_BEFORE_BREAKER_OPENS = 3;

/** ASSUMPTION: the sources say "with jitter" and give no size, so each wait may vary by up to a fifth either way. */
export const JITTER_RATIO = 0.2;

/** What CON-12 may send: the audit window is `security`, the file and label identifiers are `general` (section 5). */
export const APPROVED_DATA_CLASSES = ["security", "general"];

/** Microsoft meters assignSensitivityLabel at USD 0.00185 a call (ADR-003, OD-3 decision 4). */
export const ASSIGN_COST_PER_CALL_USD = 0.00185;

/** The client pays in sandbox and live. The simulation costs nothing, so a test reads zero here. */
export function assignCostPerCallUsd(mode: ConnectorMode): number {
  return mode === "simulated" ? 0 : ASSIGN_COST_PER_CALL_USD;
}

/** The time one call may take in all: the time-out for each try, plus the longest waits between tries. */
export function callBudgetMilliseconds(limits: AuditLabelsLimits): number {
  let longestWaits = 0;
  for (let retry = 1; retry <= limits.retryLimit; retry += 1) {
    longestWaits += limits.backOffMilliseconds * 2 ** retry * (1 + JITTER_RATIO);
  }
  return Math.ceil(limits.timeoutMilliseconds * (limits.retryLimit + 1) + longestWaits);
}
