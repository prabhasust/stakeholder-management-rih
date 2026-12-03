// How CON-13 reports a failed call: one of the nine shared categories, and the wait the tool asked for, if any.
// It carries no tool text, so nothing the tool sent can reach a log through it (CF-11).
import { isEligibleRetryCategory } from "../shared/retry";
import type { SharedErrorCategory } from "../shared/types";

export class ConnectorFailure extends Error {
  public readonly retryable: boolean;

  public constructor(
    public readonly category: SharedErrorCategory,
    public readonly retryAfterMilliseconds?: number,
  ) {
    super(`Security monitoring call failed: ${category}`);
    this.name = "ConnectorFailure";
    this.retryable = isEligibleRetryCategory(category);
  }
}
