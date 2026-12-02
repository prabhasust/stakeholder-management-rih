// How CON-14 reports a failed call: one of the nine shared categories, and the wait the tool asked for, if any.
// It carries no tool text, so nothing the tool sent can reach a log through it (CF-11).
import { isEligibleRetryCategory } from "../shared/retry";
import type { SharedErrorCategory } from "../shared/types";

export class ConnectorFailure extends Error {
  public readonly retryable: boolean;

  public constructor(
    public readonly category: SharedErrorCategory,
    public readonly retryAfterMilliseconds?: number,
    /**
     * True when the hub sent a stored read cursor and the tool answered 400 to it (D-CUR-400). The reconcile job
     * clears that cursor and reads again from the first page; it is not held as bad data and not reported as an outage.
     */
    public readonly cursorRefused = false,
  ) {
    super(`Privileged access call failed: ${category}`);
    this.name = "ConnectorFailure";
    this.retryable = isEligibleRetryCategory(category);
  }
}
