// A rate limit per client address on `/api/*` (FR-005, threat T-09), from the profile's `backend.rateLimit`.
// It uses the F-002 `TargetRateLimiter`, a fixed window. `/health/*` is not limited: it returns no data.
import { TargetRateLimiter, type TargetLimits } from "../../../../connectors/shared/types";
import type { RateLimitSetting } from "../config/environment-profile";

const MAX_TRACKED_ADDRESSES = 10_000;
const MAX_RETRY_AFTER_SECONDS = 60; // the most the contract allows in Retry-After
const UNIT_SECONDS = { second: 1, minute: 60, hour: 3600 } as const;

export class ClientRateLimit {
  private readonly limiters = new Map<string, TargetRateLimiter>();
  private readonly limits: TargetLimits;

  public constructor(private readonly setting: RateLimitSetting) {
    // The limiter reads only `rateLimit`; the other limits belong to connector calls and are not used here.
    this.limits = {
      timeoutMilliseconds: 0,
      retryLimit: 0,
      backOffMilliseconds: 0,
      circuitBreakerOpenMilliseconds: 0,
      processingLocation: "Australia",
      approvedDataClasses: [],
      rateLimit: setting,
    };
  }

  /** True when this address may make another request now. */
  public allow(clientAddress: string): boolean {
    let limiter = this.limiters.get(clientAddress);
    if (!limiter) {
      // A flood of distinct addresses must not grow memory without bound; forgetting them only forgives their history.
      if (this.limiters.size >= MAX_TRACKED_ADDRESSES) this.limiters.clear();
      limiter = new TargetRateLimiter(this.limits);
      this.limiters.set(clientAddress, limiter);
    }
    return limiter.tryAcquire();
  }

  /** What to put in Retry-After: the length of the window, at most 60 seconds. */
  public retryAfterSeconds(): number {
    return Math.min(UNIT_SECONDS[this.setting.unit], MAX_RETRY_AFTER_SECONDS);
  }
}
