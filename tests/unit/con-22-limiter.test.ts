// CON-22's request limit: a limiter that needs no data classes (NFR-002, NFR-PERF-10; T-LIM-02).
import "../support/offline-setup";
import { describe, expect, it } from "vitest";
import { createRequestRateLimiter, createTargetRateLimiter, type TargetLimits } from "../../connectors/shared/types";

describe("t_lim_02 createRequestRateLimiter", () => {
  it("builds with no data classes and grants 20 in one second, then none until the next", () => {
    const limiter = createRequestRateLimiter({ requests: 20, unit: "second" });
    const granted = Array.from({ length: 21 }, () => limiter.tryAcquire(5_000)).filter(Boolean);
    expect(granted).toHaveLength(20);
    expect(limiter.tryAcquire(5_999)).toBe(false);
    expect(limiter.tryAcquire(6_000)).toBe(true);
  });

  it("refuses a limit of zero, a fraction and an unknown unit", () => {
    expect(() => createRequestRateLimiter({ requests: 0, unit: "second" })).toThrow();
    expect(() => createRequestRateLimiter({ requests: 1.5, unit: "second" })).toThrow();
    expect(() => createRequestRateLimiter({ requests: 20, unit: "day" as "second" })).toThrow();
  });

  it("leaves createTargetRateLimiter refusing a target with no approved class", () => {
    const limits: TargetLimits = {
      timeoutMilliseconds: 1, retryLimit: 0, backOffMilliseconds: 1, circuitBreakerOpenMilliseconds: 1,
      processingLocation: "Australia", approvedDataClasses: [], rateLimit: { requests: 20, unit: "second" },
    };
    expect(() => createTargetRateLimiter(limits)).toThrow();
  });
});
