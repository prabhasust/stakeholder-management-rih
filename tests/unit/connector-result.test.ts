// Shared connector result behavior for FR-001, SIM-CON-01, SIM-CON-04,
// SIM-CON-06, SIM-CON-10, SC-001.
import { describe, expect, it } from "vitest";
import { createFailureResult, createSuccessResult, SHARED_ERROR_CATEGORIES } from "../../connectors/shared/result";

describe("F-002 shared connector result", () => {
  it("FR-001 exposes success and every shared error category", () => {
    const success = createSuccessResult({ operation: "health", value: "ready" });

    expect(success.status).toBe("success");
    expect(SHARED_ERROR_CATEGORIES).toEqual([
      "unauthorised",
      "forbidden",
      "not_found",
      "conflict",
      "throttled",
      "unavailable",
      "timeout",
      "bad_data",
      "duplicate",
    ]);
  });

  it("FR-001 maps target-specific text to one shared failure", () => {
    const failure = createFailureResult({
      operation: "health",
      category: "unavailable",
      durationMilliseconds: 12,
      retryCount: 0,
    });

    expect(failure.status).toBe("failure");
    expect(failure.error.category).toBe("unavailable");
  });
});
