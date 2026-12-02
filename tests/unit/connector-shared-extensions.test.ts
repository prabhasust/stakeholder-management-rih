// F-005 extensions to the F-002 connector-shared modules (research R-04, connector specification §6).
// Each default keeps F-002 behaviour; the record store connector opts in.
import { describe, expect, it } from "vitest";
import { CircuitBreaker } from "../../connectors/shared/circuit-breaker";
import { createFailureResult } from "../../connectors/shared/result";
import { retryConnectorCall } from "../../connectors/shared/retry";

describe("F-005 circuit breaker threshold (FR-005)", () => {
  it("opens after 5 consecutive failures and stays open 30 s", () => {
    const breaker = new CircuitBreaker(30_000, 5);
    for (let failure = 1; failure <= 4; failure += 1) {
      breaker.recordFailure(1_000);
      expect(breaker.canPass(1_000)).toBe(true);
    }
    breaker.recordFailure(1_000);
    expect(breaker.canPass(1_000)).toBe(false);
    expect(breaker.canPass(30_999)).toBe(false);
    expect(breaker.canPass(31_000)).toBe(true);
  });

  it("counts only consecutive failures", () => {
    const breaker = new CircuitBreaker(30_000, 5);
    for (let failure = 1; failure <= 4; failure += 1) breaker.recordFailure(1_000);
    breaker.recordSuccess();
    breaker.recordFailure(1_000);
    expect(breaker.canPass(1_000)).toBe(true);
  });

  it("keeps the F-002 default of opening on the first failure", () => {
    const breaker = new CircuitBreaker(1_000);
    breaker.recordFailure(100);
    expect(breaker.canPass(500)).toBe(false);
  });

  it("refuses a threshold below one", () => {
    expect(() => new CircuitBreaker(1_000, 0)).toThrow("at least one");
  });
});

describe("F-005 per-attempt limit and budget (FR-005, FR-043)", () => {
  it("cuts one attempt off at the per-attempt limit and returns timeout", async () => {
    let callCount = 0;
    const slowOperation = async (): Promise<never> => {
      callCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 200));
      throw new Error("never reached");
    };

    await expect(retryConnectorCall(slowOperation, {
      retryLimit: 0,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 5_000,
      attemptTimeoutMilliseconds: 20,
    })).rejects.toMatchObject({ category: "timeout" });
    expect(callCount).toBe(1);
  });

  it("returns throttled with the retry time when Retry-After is longer than the budget, with no earlier retry", async () => {
    let callCount = 0;
    const throttledOperation = async (): Promise<never> => {
      callCount += 1;
      throw { category: "throttled", retryAfterMilliseconds: 60_000 };
    };

    await expect(retryConnectorCall(throttledOperation, {
      retryLimit: 2,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 30_000,
      throttledWhenRetryAfterExceedsBudget: true,
    })).rejects.toMatchObject({ category: "throttled", retryAfterMilliseconds: 60_000 });
    expect(callCount).toBe(1);
  });

  it("keeps the F-002 wait-then-time-out behaviour when the option is off", async () => {
    const throttledOperation = async (): Promise<never> => {
      throw { category: "throttled", retryAfterMilliseconds: 60_000 };
    };

    await expect(retryConnectorCall(throttledOperation, {
      retryLimit: 2,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 50,
    })).rejects.toMatchObject({ category: "timeout" });
  });

  it("adds jitter to the back-off only when asked, never below the plain wait", async () => {
    const waits: number[] = [];
    let lastCallAt = Date.now();
    const failingOperation = async (): Promise<never> => {
      const now = Date.now();
      waits.push(now - lastCallAt);
      lastCallAt = now;
      throw { category: "unavailable" };
    };

    await expect(retryConnectorCall(failingOperation, {
      retryLimit: 2,
      backOffMilliseconds: 5,
      timeoutMilliseconds: 5_000,
      jitter: true,
    })).rejects.toMatchObject({ category: "unavailable" });
    expect(waits).toHaveLength(3);
    expect(waits[1]).toBeGreaterThanOrEqual(9);
    expect(waits[2]).toBeGreaterThanOrEqual(19);
  });
});

describe("F-005 ConnectorError detail (FR-004)", () => {
  it("carries the field name and rule id of a bad_data refusal", () => {
    const failure = createFailureResult({
      operation: "createRecord",
      category: "bad_data",
      durationMilliseconds: 3,
      retryCount: 0,
      fieldName: "scope",
      ruleId: "RS-01",
    });
    expect(failure.error).toMatchObject({ category: "bad_data", fieldName: "scope", ruleId: "RS-01", retryable: false });
  });

  it("leaves both absent when not given, as F-002 callers expect", () => {
    const failure = createFailureResult({
      operation: "readRecord",
      category: "not_found",
      durationMilliseconds: 1,
      retryCount: 0,
    });
    expect(failure.error.fieldName).toBeUndefined();
    expect(failure.error.ruleId).toBeUndefined();
  });
});
