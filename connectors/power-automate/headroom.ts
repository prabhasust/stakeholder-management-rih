// Request headroom (FR-012, NFR-003, NFR-PERF-10): CON-09 uses at most half of the target's request limit
// in each period. A request over that share waits for the next period. It is held back, never dropped.
import type { TargetLimits } from "../shared/types";

const PERIOD_MILLISECONDS = { second: 1000, minute: 60_000, hour: 3_600_000 } as const;
const SHARE_OF_LIMIT = 0.5;

export class Headroom {
  private readonly allowedPerPeriod: number;
  private readonly periodMilliseconds: number;
  private periodStart: number | undefined;
  private usedInPeriod = 0;

  public constructor(
    limits: TargetLimits,
    private readonly now: () => number,
    private readonly wait: (milliseconds: number) => Promise<void>,
  ) {
    this.allowedPerPeriod = Math.max(1, Math.floor(limits.rateLimit.requests * SHARE_OF_LIMIT));
    this.periodMilliseconds = PERIOD_MILLISECONDS[limits.rateLimit.unit];
  }

  /** Resolves when the caller may send one request. */
  public async acquire(): Promise<void> {
    for (;;) {
      const current = this.now();
      if (this.periodStart === undefined || current - this.periodStart >= this.periodMilliseconds) {
        this.periodStart = current;
        this.usedInPeriod = 0;
      }
      if (this.usedInPeriod < this.allowedPerPeriod) {
        this.usedInPeriod += 1;
        return;
      }
      await this.wait(this.periodStart + this.periodMilliseconds - current);
    }
  }
}
