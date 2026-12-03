// Optional jitter on back-off for FR-023, SIM-CON-05 and US4-8 (TS-CONN-FAULT).
import { describe, expect, it } from "vitest";
import { calculateRetryDelay } from "../../connectors/shared/retry";

describe("F-008 retry jitter", () => {
  it("without jitterRatio the delay is unchanged", () => {
    expect(calculateRetryDelay(100, 2)).toBe(400);
    expect(calculateRetryDelay(100, 2, undefined, () => 0.9)).toBe(400);
  });

  it("with jitterRatio the delay varies within the ratio, low end and high end", () => {
    expect(calculateRetryDelay(100, 2, 0.25, () => 0)).toBe(300);
    expect(calculateRetryDelay(100, 2, 0.25, () => 0.5)).toBe(400);
    expect(calculateRetryDelay(100, 2, 0.25, () => 1)).toBe(500);
  });

  it("every random draw stays inside the ratio", () => {
    for (let draw = 0; draw <= 1; draw += 0.05) {
      const delay = calculateRetryDelay(100, 3, 0.1, () => draw);
      expect(delay).toBeGreaterThanOrEqual(720);
      expect(delay).toBeLessThanOrEqual(880);
    }
  });

  it("a ratio outside 0 to 1 is refused", () => {
    expect(() => calculateRetryDelay(100, 1, 1.5)).toThrow(/jitter/i);
    expect(() => calculateRetryDelay(100, 1, -0.1)).toThrow(/jitter/i);
  });
});
