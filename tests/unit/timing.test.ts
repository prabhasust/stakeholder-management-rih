// Unit tests for the three timing modes with an injected clock: FR-004, FR-014, NFR-001, NFR-004,
// SIM-RT-03, T-UNIT-TIM, NV-01(a).
import { describe, expect, it } from "vitest";
import {
  FAST_FACTOR, chooseTimingMode, clockRate, orderSteps, planOffsets, runOnSchedule, type TimingClock,
} from "../../mocks/scenario-engine/timing";

const HOUR = 3600 * 1000;

/** A clock that only records what was waited for, and lets each play take processing time. */
function fakeClock(): TimingClock & { waited: number[]; advance(ms: number): void } {
  let real = 1_000_000;
  const waited: number[] = [];
  return {
    waited,
    now: () => real,
    advance: (ms) => { real += ms; },
    waitUntil: async (when) => { waited.push(when); if (when > real) real = when; },
  };
}

describe("F-043 timing", () => {
  it("FR-004 fast mode schedules real offsets of simulated offsets divided by 208, within 1 ms", () => {
    const start = Date.UTC(2026, 11, 7);
    const simulated = [0, 1, 24, 104].map((hours) => start + hours * HOUR);
    const offsets = planOffsets(simulated, start, "fast");
    simulated.forEach((time, index) => expect(Math.abs(offsets[index] - (time - start) / 208)).toBeLessThan(1));
    expect(FAST_FACTOR).toBe(208);
  });

  it("NFR-001 the 104 hours from Monday 09:00 to Friday 17:00 plan to 30 minutes", () => {
    const start = Date.UTC(2026, 11, 6, 22);
    const offsets = planOffsets([start, start + 104 * HOUR], start, "fast");
    expect(offsets[1]).toBeCloseTo(30 * 60 * 1000, -2);
  });

  it("FR-004 processing time does not accumulate: each wait is against the run's start", async () => {
    const clock = fakeClock();
    const start = clock.now();
    const played: number[] = [];
    await runOnSchedule(
      [100, 200, 300].map((offsetMs) => ({ offsetMs, play: async () => { clock.advance(40); played.push(clock.now()); } })),
      clock, start,
    );
    expect(clock.waited).toEqual([start + 100, start + 200, start + 300]);
  });

  it("FR-004 live mode uses the real clock at rate 1 and plays past steps at once", () => {
    const start = Date.UTC(2026, 11, 7, 12);
    const offsets = planOffsets([start - 5 * HOUR, start, start + 2 * HOUR], start, "live");
    expect(offsets).toEqual([0, 0, 2 * HOUR]);
    expect(clockRate("live")).toBe(1);
    expect(clockRate("fast")).toBe(208);
    expect(clockRate("step")).toBe(0);
  });

  it("FR-004 step mode has no schedule: planning it is refused so nothing plays without a trigger", () => {
    expect(() => planOffsets([0], 0, "step" as never)).toThrow("step");
  });

  it("FR-014 same-time steps keep file order and the sort is stable", () => {
    const ordered = orderSteps([
      { index: 1, simulatedMs: 500 }, { index: 2, simulatedMs: 100 }, { index: 3, simulatedMs: 500 },
      { index: 4, simulatedMs: 100 }, { index: 5, simulatedMs: 500 },
    ]);
    expect(ordered.map((entry) => entry.index)).toEqual([2, 4, 1, 3, 5]);
  });

  it("FR-004 the file's timing mode is used unless the starter chooses another", () => {
    expect(chooseTimingMode("fast", undefined)).toBe("fast");
    expect(chooseTimingMode("fast", "step")).toBe("step");
    expect(chooseTimingMode("live", "fast")).toBe("fast");
  });

  it("FR-004 an abandoned schedule stops before the next step", async () => {
    const clock = fakeClock();
    const played: number[] = [];
    const controller = new AbortController();
    await runOnSchedule(
      [0, 10, 20].map((offsetMs) => ({ offsetMs, play: async () => { played.push(offsetMs); if (offsetMs === 10) controller.abort(); } })),
      clock, clock.now(), controller.signal,
    );
    expect(played).toEqual([0, 10]);
  });
});
