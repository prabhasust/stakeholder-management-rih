// F-031 T014 (TS-15, TS-23 unit part; FR-016, FR-017; A-15): the digest time, week and window in Canberra time, across
// both daylight-saving change weekends. Canberra is Australia/Sydney: +11:00 in summer, +10:00 in winter. In 2026 the
// clocks go back on Sunday 5 April (03:00 to 02:00) and forward on Sunday 4 October (02:00 to 03:00).
import { describe, expect, it } from "vitest";
import { digestTimeOf, digestWeekOf, digestWindowOf } from "../../packages/data-quality-rules";

const MONDAY_SEVEN = { day: "monday", time: "07:00" } as const;

describe("digestTimeOf", () => {
  it("is the latest Monday 07:00 Canberra time not after now", () => {
    // T = Tuesday 2026-12-01 10:00 Canberra (+11:00): the Monday before is 2026-11-30 07:00 +11:00.
    const now = new Date("2026-12-01T10:00:00+11:00");
    expect(digestTimeOf(now, MONDAY_SEVEN).toISOString()).toBe(new Date("2026-11-30T07:00:00+11:00").toISOString());
  });

  it("is that moment itself at 07:00 exactly, and the week before at 06:59", () => {
    expect(digestTimeOf(new Date("2026-11-30T07:00:00+11:00"), MONDAY_SEVEN).toISOString()).toBe(new Date("2026-11-30T07:00:00+11:00").toISOString());
    expect(digestTimeOf(new Date("2026-11-30T06:59:00+11:00"), MONDAY_SEVEN).toISOString()).toBe(new Date("2026-11-23T07:00:00+11:00").toISOString());
  });

  it("follows a user's other day", () => {
    const now = new Date("2026-12-01T10:00:00+11:00"); // a Tuesday
    expect(digestTimeOf(now, { day: "friday", time: "16:30" }).toISOString()).toBe(new Date("2026-11-27T16:30:00+11:00").toISOString());
    expect(digestTimeOf(now, { day: "tuesday", time: "09:00" }).toISOString()).toBe(new Date("2026-12-01T09:00:00+11:00").toISOString());
  });

  it("still gives 07:00 local on the Monday after the clocks go back (5 April 2026)", () => {
    const now = new Date("2026-04-06T12:00:00+10:00");
    expect(digestTimeOf(now, MONDAY_SEVEN).toISOString()).toBe(new Date("2026-04-06T07:00:00+10:00").toISOString());
  });

  it("still gives 07:00 local on the Monday after the clocks go forward (4 October 2026)", () => {
    const now = new Date("2026-10-05T12:00:00+11:00");
    expect(digestTimeOf(now, MONDAY_SEVEN).toISOString()).toBe(new Date("2026-10-05T07:00:00+11:00").toISOString());
  });

  it("gives the Sunday-of-change digest its local time", () => {
    // A user who chose Sunday 07:00: on 5 April the day is 25 hours long, and 07:00 is +10:00 (after the change).
    const now = new Date("2026-04-05T20:00:00+10:00");
    expect(digestTimeOf(now, { day: "sunday", time: "07:00" }).toISOString()).toBe(new Date("2026-04-05T07:00:00+10:00").toISOString());
  });
});

describe("digestWeekOf", () => {
  it("is the ISO week of the Canberra date of the digest time", () => {
    expect(digestWeekOf(new Date("2026-11-30T07:00:00+11:00"))).toBe("2026-W49");
    expect(digestWeekOf(new Date("2026-12-28T07:00:00+11:00"))).toBe("2026-W53");
    expect(digestWeekOf(new Date("2027-01-04T07:00:00+11:00"))).toBe("2027-W01");
  });

  it("uses the Canberra date, not the UTC date", () => {
    // 2026-11-30 07:00 +11:00 is 2026-11-29 20:00 UTC, a Sunday in UTC, still week 49 by the Canberra Monday.
    expect(digestWeekOf(new Date("2026-11-29T20:00:00Z"))).toBe("2026-W49");
  });
});

describe("digestWindowOf (A-15)", () => {
  it("runs 7 days back to the digest time, both ends included", () => {
    const window = digestWindowOf(new Date("2026-11-30T07:00:00+11:00"));
    expect(window.from.toISOString()).toBe(new Date("2026-11-23T07:00:00+11:00").toISOString());
    expect(window.to.toISOString()).toBe(new Date("2026-11-30T07:00:00+11:00").toISOString());
    expect(window.includes(window.from)).toBe(true);
    expect(window.includes(window.to)).toBe(true);
    expect(window.includes(new Date(window.from.getTime() - 1))).toBe(false);
    expect(window.includes(new Date(window.to.getTime() + 1))).toBe(false);
  });

  it("keeps the same local time across a daylight-saving change", () => {
    // Monday 6 April 07:00 (+10:00) back to Monday 30 March 07:00 (+11:00): 7 local days, 169 hours.
    const window = digestWindowOf(new Date("2026-04-06T07:00:00+10:00"));
    expect(window.from.toISOString()).toBe(new Date("2026-03-30T07:00:00+11:00").toISOString());
    // And forward: Monday 5 October 07:00 (+11:00) back to Monday 28 September 07:00 (+10:00): 167 hours.
    const forward = digestWindowOf(new Date("2026-10-05T07:00:00+11:00"));
    expect(forward.from.toISOString()).toBe(new Date("2026-09-28T07:00:00+10:00").toISOString());
  });
});
