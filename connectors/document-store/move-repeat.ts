// How a move repeats a failed step inside one call (FR-006, FR-010; DEC-F007-17). A step that failed for a passing
// reason (SharePoint busy, down, or slow) is tried again: first after 500 ms, then each wait doubles, never more than
// 30,000 ms, never sooner than a `Retry-After`, and never past the move's budget, 840,000 ms from the request. Any
// other failure ends the step at once. There is no jitter, so the waits are exact and a test reads them from the
// mock's log (T-MOV-09).
import type { SharedErrorCategory } from "../shared/types";
import { asFailure, makeFailure } from "./failure";

/** The longest wait between two tries of a step. */
export const MOVE_BACK_OFF_LIMIT_MILLISECONDS = 30_000;

/** The failures that pass: worth another try. A write that timed out is safe to repeat here, as each step checks first. */
const PASSING: ReadonlySet<SharedErrorCategory> = new Set(["throttled", "unavailable", "timeout"]);

export interface MoveBudget {
  /** The time (`Date.now()`) the move must answer by: the request time plus 840,000 ms. */
  deadline: number;
  /** The first wait, 500 ms (DEC-F007-08). */
  firstWaitMilliseconds: number;
  /** Told each time a step is tried again, so the call's diagnostic counts the repeats (FR-017). */
  onRepeat?: () => void;
}

export const pause = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * Runs one step until it works. A passing failure is tried again after the next wait; when that wait would end past
 * the deadline, the step ends with `timeout`. Any other failure is thrown as it is.
 */
export async function repeatStep<T>(step: () => Promise<T>, budget: MoveBudget): Promise<T> {
  let wait = budget.firstWaitMilliseconds;
  for (;;) {
    try {
      return await step();
    } catch (error) {
      const failure = asFailure(error);
      if (!PASSING.has(failure.category)) throw failure;
      const waitNow = Math.max(wait, failure.retryAfterMilliseconds ?? 0);
      if (Date.now() + waitNow >= budget.deadline) throw makeFailure("timeout");
      await pause(waitNow);
      budget.onRepeat?.();
      wait = Math.min(wait * 2, MOVE_BACK_OFF_LIMIT_MILLISECONDS);
    }
  }
}
