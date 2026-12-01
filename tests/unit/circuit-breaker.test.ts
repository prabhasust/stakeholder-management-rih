// Circuit-breaker behavior for FR-002, FR-016, IA-09 and IA-10.
import { describe, expect, it } from "vitest";
import { CircuitBreaker } from "../../connectors/shared/circuit-breaker";

describe("F-002 circuit breaker", () => {
  it("FR-002 refuses calls through the open period", () => {
    const breaker = new CircuitBreaker(1000);
    breaker.recordFailure(100);
    expect(breaker.canPass(500)).toBe(false);
    expect(breaker.canPass(1100)).toBe(true);
  });

  it("FR-002 rejects a missing open period", () => {
    expect(() => new CircuitBreaker(0)).toThrow("greater than zero");
  });
});
