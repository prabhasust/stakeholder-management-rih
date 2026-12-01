// Unit tests for the per-run simulated clock: FR-005, T-CON-CLK.
import { describe, expect, it } from "vitest";
import { SimulatedClock } from "../../mocks/shared/simulated-clock";

const NINE_AM = "2026-12-07T09:00:00+11:00";

function clockWithRealTime(start: number): { clock: SimulatedClock; advance: (ms: number) => void } {
  let real = start;
  return { clock: new SimulatedClock(() => real), advance: (ms) => { real += ms; } };
}

describe("F-043 simulated clock", () => {
  it("FR-005 mock now follows the rate: 208, 1 and 0", () => {
    for (const [rate, expectedAdvanceMs] of [[208, 208_000], [1, 1_000], [0, 0]] as const) {
      const { clock, advance } = clockWithRealTime(1_000_000);
      clock.set(NINE_AM, rate);
      advance(1_000);
      expect(clock.now()?.getTime()).toBe(Date.parse(NINE_AM) + expectedAdvanceMs);
    }
  });

  it("FR-005 has no time until one is set, and a reset clears it", () => {
    const { clock } = clockWithRealTime(0);
    expect(clock.now()).toBeUndefined();
    expect(clock.read()).toBeUndefined();
    clock.set(NINE_AM, 1);
    expect(clock.read()).toEqual({ simulatedTime: NINE_AM, rate: 1 });
    clock.clear();
    expect(clock.now()).toBeUndefined();
    expect(clock.read()).toBeUndefined();
  });

  it("FR-005 refuses a time earlier than the one already set, with reason time-backwards", () => {
    const { clock } = clockWithRealTime(0);
    clock.set("2026-12-07T10:00:00+11:00", 208);
    const refused = clock.set(NINE_AM, 208);
    expect(refused).toEqual({ ok: false, reason: "time-backwards" });
    expect(clock.read()?.simulatedTime).toBe("2026-12-07T10:00:00+11:00");
  });

  it("FR-005 accepts the same time again and a later time", () => {
    const { clock } = clockWithRealTime(0);
    expect(clock.set(NINE_AM, 1)).toEqual({ ok: true });
    expect(clock.set(NINE_AM, 208)).toEqual({ ok: true });
    expect(clock.set("2026-12-07T09:30:00+11:00", 208)).toEqual({ ok: true });
  });

  it("FR-005 refuses a rate outside 0 to 10000 and a time that is not a date", () => {
    const { clock } = clockWithRealTime(0);
    expect(clock.set(NINE_AM, 10_001)).toEqual({ ok: false, reason: "invalid-clock" });
    expect(clock.set("not a date", 1)).toEqual({ ok: false, reason: "invalid-clock" });
  });
});
