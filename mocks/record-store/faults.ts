// The five F-002 fault modes, answered in the copied Dataverse format (FR-030, SIM-MCK-05,
// SIM-M365-02, SIM-M365-03). The mode comes from the F-002 fault switch on the run manager; the
// delay and the Retry-After value come from the F-002 fault definitions, so there is one source.
import { applyMockFaultToResponse, getFaultBehavior, type FaultMode } from "../shared/fault-modes";
import { ERROR_CODES, errorReply, type Reply } from "./reply";
import type { ColumnValues } from "./store";

const MAX_PAGE_ROWS = 100;

/**
 * Applies the fault modes that act before an operation runs. `down` and `throttled` answer at once and
 * nothing is applied, a delete included. `slow` waits, then lets the operation run. Returns the reply
 * to send, or nothing when the operation should run.
 */
export async function replyForFault(mode: FaultMode, slowDelayMilliseconds?: number, retryAfterSecondsOverride?: number): Promise<Reply | undefined> {
  if (mode === "down") {
    return errorReply(503, ERROR_CODES.unavailable, "The service is unavailable.");
  }
  if (mode === "throttled") {
    const retryAfterSeconds = retryAfterSecondsOverride ?? applyMockFaultToResponse("throttled", 200, {}).retryAfterSeconds ?? 30;
    return errorReply(429, ERROR_CODES.throttled, "Too many requests. Try again later.", { "Retry-After": String(retryAfterSeconds) });
  }
  if (mode === "slow") {
    const delay = slowDelayMilliseconds ?? getFaultBehavior(mode).delayMilliseconds;
    // unref so a pending delay never keeps a finished test process alive.
    await new Promise<void>((resolve) => setTimeout(resolve, delay).unref());
  }
  return undefined;
}

/** `bad_data`: a 200 whose body fails the contract, taken from the seed's malformed fixture. */
export function malformedPage(fixture: ColumnValues): Reply {
  return { status: 200, body: { value: [fixture] } };
}

/** `duplicate`: the first row of a page comes twice. The page stays within the contract's 100-row limit. */
export function withDuplicateRow<T>(rows: T[]): T[] {
  if (rows.length === 0) return rows;
  return [rows[0], ...rows].slice(0, MAX_PAGE_ROWS);
}
