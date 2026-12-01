// Retry behavior for FR-002, FR-016, NFR-INT-03, CHK033 and SIM-CON-05.
import { describe, expect, it } from "vitest";
import { calculateRetryDelay, isEligibleRetryCategory, parseRetryAfter, retryConnectorCall } from "../../connectors/shared/retry";
import { validateTargetLimits } from "../../connectors/shared/types";

describe("F-002 bounded retry", () => {
  it("FR-002 retries only timeout, unavailable and throttled outcomes", () => {
    expect(isEligibleRetryCategory("timeout")).toBe(true);
    expect(isEligibleRetryCategory("unavailable")).toBe(true);
    expect(isEligibleRetryCategory("throttled")).toBe(true);
    expect(isEligibleRetryCategory("forbidden")).toBe(false);
  });

  it("CHK033 accepts Retry-After seconds and uses bounded back-off", () => {
    expect(parseRetryAfter("30", 1000)).toBe(30000);
    expect(calculateRetryDelay(1000, 2)).toBe(4000);
  });

  it("CHK033 rejects invalid Retry-After guidance", () => {
    expect(parseRetryAfter("not-a-duration", 1000)).toBe(1000);
  });

  it("FR-002 does not repeat a forbidden caller failure", async () => {
    let callCount = 0;
    const operation = async (): Promise<never> => {
      callCount += 1;
      throw { category: "forbidden" };
    };

    await expect(retryConnectorCall(operation, {
      retryLimit: 3,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 100,
    })).rejects.toMatchObject({ category: "forbidden" });
    expect(callCount).toBe(1);
  });

  it("FR-002 retries throttling only within the operation timeout", async () => {
    let callCount = 0;
    const operation = async (): Promise<never> => {
      callCount += 1;
      throw { category: "throttled", retryAfterMilliseconds: 1 };
    };

    await expect(retryConnectorCall(operation, {
      retryLimit: 2,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 100,
    })).rejects.toMatchObject({ category: "throttled" });
    expect(callCount).toBe(3);
  });

  it("FR-002 returns and retries the shared timeout shape within retry and operation limits", async () => {
    let callCount = 0;
    const operation = async (): Promise<never> => {
      callCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 50));
      throw new Error("operation ended");
    };

    await expect(retryConnectorCall(operation, {
      retryLimit: 2,
      backOffMilliseconds: 1,
      timeoutMilliseconds: 20,
    })).rejects.toEqual(expect.objectContaining({
      category: "timeout",
      retryable: true,
    }));
    expect(callCount).toBeGreaterThanOrEqual(1);
    expect(callCount).toBeLessThanOrEqual(3);
  });

  it("FR-016 requires an approved target rate limit", () => {
    const missing = validateTargetLimits({
      timeoutMilliseconds: 100,
      retryLimit: 2,
      backOffMilliseconds: 10,
      circuitBreakerOpenMilliseconds: 100,
      processingLocation: "Australia",
      approvedDataClasses: ["general"],
      rateLimit: undefined as unknown as { requests: number; unit: "minute" },
    });

    expect(missing).toContain("Rate limit");
  });
});
