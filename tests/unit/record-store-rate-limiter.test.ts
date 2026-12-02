// The per-user limiter keeps the connector at no more than half of a configured request limit
// (NFR-003, NFR-PERF-10, NFR-INT-11). The limit here is a fixture of this test; the catalogue has none for
// SYS-006, so the product's limit and its performance test are F-036's (DEC-F005-05, P-RATE-01).
import { describe, expect, it } from "vitest";
import { createPerUserRateLimiter } from "../../connectors/shared/rate-limiter";
import type { TargetLimits } from "../../connectors/shared/types";

const FIXTURE_LIMITS: TargetLimits = {
  timeoutMilliseconds: 30000, retryLimit: 2, backOffMilliseconds: 250, circuitBreakerOpenMilliseconds: 30000,
  processingLocation: "Australia", approvedDataClasses: ["general"], rateLimit: { requests: 10, unit: "second" },
};

describe("the per-user limiter at 50% of the configured limit", () => {
  it("allows 5 of a limit of 10 in one second, and tells the 6th caller how long to wait", () => {
    const limiter = createPerUserRateLimiter(FIXTURE_LIMITS);
    const start = 1_000_000;
    const answers = Array.from({ length: 8 }, () => limiter.tryAcquire("user-a", start));
    expect(answers.filter((answer) => answer.allowed)).toHaveLength(5);
    const refused = answers[5];
    expect(refused.allowed).toBe(false);
    expect(refused.allowed === false && refused.waitMilliseconds).toBeGreaterThan(0);
    expect(refused.allowed === false && refused.waitMilliseconds).toBeLessThanOrEqual(1000);
  });

  it("counts each user on their own", () => {
    const limiter = createPerUserRateLimiter(FIXTURE_LIMITS);
    for (let call = 0; call < 5; call += 1) limiter.tryAcquire("user-a", 0);
    expect(limiter.tryAcquire("user-a", 0).allowed).toBe(false);
    expect(limiter.tryAcquire("user-b", 0).allowed).toBe(true);
  });

  it("starts a new window after the unit has passed", () => {
    const limiter = createPerUserRateLimiter(FIXTURE_LIMITS);
    for (let call = 0; call < 5; call += 1) limiter.tryAcquire("user-a", 0);
    expect(limiter.tryAcquire("user-a", 999).allowed).toBe(false);
    expect(limiter.tryAcquire("user-a", 1000).allowed).toBe(true);
  });

  it("reports usage as at most 50% of the configured limit", () => {
    const limiter = createPerUserRateLimiter(FIXTURE_LIMITS);
    for (let call = 0; call < 20; call += 1) limiter.tryAcquire("user-a", 0);
    const [report] = limiter.usageReport(0);
    expect(report).toMatchObject({ user: "user-a", requestsInWindow: 5, configuredLimit: 10, allowedLimit: 5 });
    expect(report.percentOfConfigured).toBeLessThanOrEqual(50);
  });

  it("refuses a configured limit too small to halve", () => {
    expect(() => createPerUserRateLimiter({ ...FIXTURE_LIMITS, rateLimit: { requests: 1, unit: "second" } })).toThrow(/at least 2/);
  });
});
