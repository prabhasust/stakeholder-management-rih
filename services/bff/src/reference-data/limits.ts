// What the reference-data read may spend on the database (contracts/wider-backend-ports.md section 3; P-05, NFR-PERF-02): one
// attempt, and no more than 1,000 ms for it, so an answer is given within 1,500 ms for 95% of requests even when the database is
// slow. The connector's own limits (8,000 ms, two retries) are for work with no person waiting; this call has one.
import type { CallLimits } from "../../../../connectors/shared/wider-backend";

export const REFERENCE_CALL_LIMITS: Readonly<Required<CallLimits>> = { maxAttempts: 1, timeoutMilliseconds: 1000 };

/**
 * The answer is due within 1,500 ms (P-05). The request has already spent some of that before the database is asked (sign-in,
 * the settings read), so the database is given what is left of 1,400 ms, never more than 1,000 ms and never less than 200 ms.
 */
const ANSWER_BUDGET_MILLISECONDS = 1400;
const SHORTEST_CALL_MILLISECONDS = 200;

export function referenceCallLimits(requestStartedAt: number | undefined, now: number = Date.now()): Readonly<Required<CallLimits>> {
  if (requestStartedAt === undefined) return REFERENCE_CALL_LIMITS;
  const left = requestStartedAt + ANSWER_BUDGET_MILLISECONDS - now;
  return { maxAttempts: 1, timeoutMilliseconds: Math.max(SHORTEST_CALL_MILLISECONDS, Math.min(REFERENCE_CALL_LIMITS.timeoutMilliseconds, left)) };
}

/** The fixed text of each reason a read is not available (contracts/reference-data-bff.openapi.yaml, ReferenceReason). Never vendor text. */
export const REFERENCE_REASON_TEXT = {
  database_unavailable: "The reference database is not available right now.",
  database_bad_data: "The reference database gave an answer that could not be read.",
  cursor_unknown: "The list can no longer be continued from this point. Start again from the first page.",
} as const;
