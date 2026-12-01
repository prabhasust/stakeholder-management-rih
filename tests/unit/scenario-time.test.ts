// Unit tests for scenario time: FR-005, research R5, SIM-RT-04, SIM-RT-08, SYN-TIM-01, SYN-TIM-02,
// PD-02, CHK018, T-UNIT-TIME. All times are Australia/Sydney wall-clock time.
import { describe, expect, it } from "vitest";
import { FAST_FACTOR, planOffsets } from "../../mocks/scenario-engine/timing";
import { ScenarioTimeError, resolveStepTime, stepTimeOrdinal } from "../../mocks/scenario-engine/scenario-time";

// 2026-12-09 is a Wednesday; the week of 2026-12-07 has no daylight-saving change (UTC+11).
const WEDNESDAY = new Date("2026-12-09T10:00:00+11:00");
const SATURDAY = new Date("2026-12-12T10:00:00+11:00");
const SUNDAY = new Date("2026-12-13T23:30:00+11:00");

// Daylight saving starts in Sydney on Sunday 2026-10-04 at 02:00, so that week is UTC+10 then UTC+11.
const DST_SATURDAY = new Date("2026-10-03T12:00:00+10:00");
const DST_SUNDAY = new Date("2026-10-04T12:00:00+11:00");

describe("F-043 scenario time", () => {
  it("FR-005 maps Mon 09:00 to the Monday of T's Monday-to-Sunday week, for T on a Wednesday, a Saturday and a Sunday", () => {
    for (const today of [WEDNESDAY, SATURDAY, SUNDAY]) {
      expect(resolveStepTime("Mon 09:00", today).iso).toBe("2026-12-07T09:00:00+11:00");
    }
  });

  it("FR-005 maps each weekday of the week that contains T", () => {
    expect(resolveStepTime("Fri 17:00", WEDNESDAY).iso).toBe("2026-12-11T17:00:00+11:00");
    expect(resolveStepTime("Sun 08:30", WEDNESDAY).iso).toBe("2026-12-13T08:30:00+11:00");
  });

  it("FR-005 applies the right offset in a week that crosses a daylight-saving change", () => {
    for (const today of [DST_SATURDAY, DST_SUNDAY]) {
      expect(resolveStepTime("Mon 09:00", today).iso).toBe("2026-09-28T09:00:00+10:00");
      expect(resolveStepTime("Sat 09:00", today).iso).toBe("2026-10-03T09:00:00+10:00");
      expect(resolveStepTime("Sun 09:00", today).iso).toBe("2026-10-04T09:00:00+11:00");
    }
  });

  it("FR-005 Fri 17:00 +3w on closes_at is the Friday three weeks on from the Friday of T's week", () => {
    // T's week has Friday 2026-12-11; three weeks later is Friday 2027-01-01.
    expect(resolveStepTime("Fri 17:00 +3w", WEDNESDAY, { allowWeeks: true }).iso).toBe("2027-01-01T17:00:00+11:00");
  });

  it("FR-005 the same offset on at is refused with invalid-time", () => {
    expect(() => resolveStepTime("Fri 17:00 +3w", WEDNESDAY)).toThrow(ScenarioTimeError);
    expect(() => resolveStepTime("Fri 17:00 +27w", WEDNESDAY, { allowWeeks: true })).toThrow(ScenarioTimeError);
    expect(() => resolveStepTime("Someday 09:00", WEDNESDAY)).toThrow(ScenarioTimeError);
  });

  it("FR-005 orders times within a week and across week offsets, so closes_at can be compared with its step", () => {
    expect(stepTimeOrdinal("Mon 09:00")).toBeLessThan(stepTimeOrdinal("Mon 09:01"));
    expect(stepTimeOrdinal("Sun 23:59")).toBeLessThan(stepTimeOrdinal("Mon 00:00 +1w"));
    expect(stepTimeOrdinal("Mon 08:00")).toBeLessThan(stepTimeOrdinal("Mon 09:00"));
  });

  it("FR-004 a step before T plays at once in fast timing mode, so its real offset is zero", () => {
    const monday = resolveStepTime("Mon 09:00", WEDNESDAY).instant.getTime();
    const friday = resolveStepTime("Fri 17:00", WEDNESDAY).instant.getTime();
    const offsets = planOffsets([monday, friday], WEDNESDAY.getTime(), "fast");
    expect(offsets[0]).toBe(0);
    expect(offsets[1]).toBeCloseTo((friday - WEDNESDAY.getTime()) / FAST_FACTOR, 3);
  });

  it("FR-004 a Saturday and a Sunday step play at the same factor (208) as the weekday steps", () => {
    const friday = resolveStepTime("Fri 17:00", WEDNESDAY).instant.getTime();
    const saturday = friday + 24 * 3600 * 1000;
    const thursday = friday - 24 * 3600 * 1000;
    const [offThursday, offFriday, offSaturday] = planOffsets([thursday, friday, saturday], thursday, "fast");
    expect(offFriday - offThursday).toBeCloseTo(offSaturday - offFriday, 6);
    expect(offSaturday - offFriday).toBeCloseTo(24 * 3600 * 1000 / 208, 6);
  });
});
