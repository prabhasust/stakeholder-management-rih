// Circuit-breaker behavior for FR-002.

export type CircuitBreakerState = "closed" | "open";

/** Tracks repeated target failures for a named open period. */
export class CircuitBreaker {
  private state: CircuitBreakerState = "closed";
  private openedAtMilliseconds: number | undefined;
  private consecutiveFailures = 0;

  /** The threshold defaults to 1, so F-002 callers still open on the first failure. */
  public constructor(
    private readonly openPeriodMilliseconds: number,
    private readonly failureThreshold: number = 1,
  ) {
    if (!Number.isFinite(openPeriodMilliseconds) || openPeriodMilliseconds <= 0) {
      throw new Error("Circuit-breaker open period must be greater than zero");
    }
    if (!Number.isInteger(failureThreshold) || failureThreshold < 1) {
      throw new Error("Circuit-breaker failure threshold must be at least one");
    }
  }

  /** Returns whether a call may pass the circuit. */
  public canPass(nowMilliseconds: number = Date.now()): boolean {
    if (this.state !== "open") return true;
    if (this.openedAtMilliseconds === undefined) return false;
    if (nowMilliseconds - this.openedAtMilliseconds >= this.openPeriodMilliseconds) {
      this.state = "closed";
      this.openedAtMilliseconds = undefined;
      this.consecutiveFailures = 0;
      return true;
    }
    return false;
  }

  /** Opens the circuit once the consecutive failures reach the threshold. */
  public recordFailure(nowMilliseconds: number = Date.now()): void {
    this.consecutiveFailures += 1;
    if (this.consecutiveFailures < this.failureThreshold) return;
    this.state = "open";
    this.openedAtMilliseconds = nowMilliseconds;
  }

  /** Closes the circuit after a successful call. */
  public recordSuccess(): void {
    this.consecutiveFailures = 0;
    this.state = "closed";
    this.openedAtMilliseconds = undefined;
  }

  /** Returns the current state. */
  public getState(): CircuitBreakerState {
    return this.state;
  }
}
