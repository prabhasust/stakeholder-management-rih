// Circuit-breaker behavior for FR-002.

export type CircuitBreakerState = "closed" | "open";

/** Tracks repeated target failures for a named open period. */
export class CircuitBreaker {
  private state: CircuitBreakerState = "closed";
  private openedAtMilliseconds: number | undefined;

  public constructor(private readonly openPeriodMilliseconds: number) {
    if (!Number.isFinite(openPeriodMilliseconds) || openPeriodMilliseconds <= 0) {
      throw new Error("Circuit-breaker open period must be greater than zero");
    }
  }

  /** Returns whether a call may pass the circuit. */
  public canPass(nowMilliseconds: number = Date.now()): boolean {
    if (this.state !== "open") return true;
    if (this.openedAtMilliseconds === undefined) return false;
    if (nowMilliseconds - this.openedAtMilliseconds >= this.openPeriodMilliseconds) {
      this.state = "closed";
      this.openedAtMilliseconds = undefined;
      return true;
    }
    return false;
  }

  /** Opens the circuit after repeated target failure. */
  public recordFailure(nowMilliseconds: number = Date.now()): void {
    this.state = "open";
    this.openedAtMilliseconds = nowMilliseconds;
  }

  /** Closes the circuit after a successful call. */
  public recordSuccess(): void {
    this.state = "closed";
    this.openedAtMilliseconds = undefined;
  }

  /** Returns the current state. */
  public getState(): CircuitBreakerState {
    return this.state;
  }
}
