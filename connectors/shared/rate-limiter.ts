// A per-user request limiter that keeps a connector at half of a configured limit (NFR-003, NFR-PERF-10).
// It wraps the F-002 `TargetRateLimiter`, one per user, and reports usage. It holds no product limit: the
// limit comes from the connector's settings, and for SYS-006 the product value is F-036's (DEC-F005-05).
import { createTargetRateLimiter, type TargetLimits, type TargetRateLimiter } from "./types";

/** The share of the configured limit a connector may use, so other callers of the same service keep room. */
const SHARE_OF_LIMIT = 0.5;

const UNIT_MILLISECONDS = { second: 1000, minute: 60_000, hour: 3_600_000 } as const;

export type Acquired = { allowed: true } | { allowed: false; waitMilliseconds: number };

export interface RequestUsage {
  /** The user's reference (never a token). */
  user: string;
  requestsInWindow: number;
  configuredLimit: number;
  allowedLimit: number;
  percentOfConfigured: number;
}

interface UserWindow {
  limiter: TargetRateLimiter;
  startedAt: number;
  granted: number;
}

export interface PerUserRateLimiter {
  /** Counts one request for the user, or says how long to wait for the next window. */
  tryAcquire(user: string, nowMilliseconds?: number): Acquired;
  /** The requests each user has made in their current window. */
  usageReport(nowMilliseconds?: number): RequestUsage[];
}

/** Builds the limiter at 50% of `limits.rateLimit`; a configured limit of one cannot be halved and is refused. */
export function createPerUserRateLimiter(limits: TargetLimits): PerUserRateLimiter {
  const configured = limits.rateLimit.requests;
  if (!Number.isInteger(configured) || configured < 2) {
    throw new Error("The configured request limit must be at least 2, so half of it is at least one request.");
  }
  const allowedLimit = Math.floor(configured * SHARE_OF_LIMIT);
  const halved: TargetLimits = { ...limits, rateLimit: { ...limits.rateLimit, requests: allowedLimit } };
  const unit = UNIT_MILLISECONDS[limits.rateLimit.unit];
  const users = new Map<string, UserWindow>();

  function windowOf(user: string, now: number): UserWindow {
    let window = users.get(user);
    if (!window) {
      window = { limiter: createTargetRateLimiter(halved), startedAt: now, granted: 0 };
      users.set(user, window);
    }
    if (now - window.startedAt >= unit) {
      window.startedAt = now;
      window.granted = 0;
    }
    return window;
  }

  return {
    tryAcquire(user, now = Date.now()) {
      const window = windowOf(user, now);
      if (!window.limiter.tryAcquire(now, unit)) return { allowed: false, waitMilliseconds: Math.max(1, window.startedAt + unit - now) };
      window.granted += 1;
      return { allowed: true };
    },
    usageReport(now = Date.now()) {
      return [...users.entries()].map(([user]) => {
        const window = windowOf(user, now);
        return {
          user, requestsInWindow: window.granted, configuredLimit: configured, allowedLimit,
          percentOfConfigured: (window.granted / configured) * 100,
        };
      });
    },
  };
}
