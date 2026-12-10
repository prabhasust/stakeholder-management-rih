// T-AUSE-08 (FR-019, FR-022; data-model.md §5.1 and §5.1a): a week runs Monday 00:00 to the next Monday 00:00 on a
// Canberra clock and is named by its Monday. The week maths is one module, used by the backend, the records mock and
// the generator. Synthetic instants only.
import { describe, expect, it } from "vitest";
import { addWeeks, weekBounds, weekShiftBetween, weekStartOf } from "../../packages/canonical-model/weeks";

const HOUR = 60 * 60 * 1000;

describe("T-AUSE-08 weekStartOf names the Monday of the Canberra week", () => {
  it("names a Tuesday by the Monday before it", () => {
    expect(weekStartOf(new Date("2026-12-01T00:00:00Z"))).toBe("2026-11-30");
  });

  it("changes week at Monday 00:00 Canberra time (13:00 UTC on the Sunday, in summer), not at UTC midnight", () => {
    expect(weekStartOf(new Date("2026-12-06T12:59:59Z"))).toBe("2026-11-30");
    expect(weekStartOf(new Date("2026-12-06T13:00:00Z"))).toBe("2026-12-07");
  });

  it("changes week at 14:00 UTC on the Sunday in winter", () => {
    expect(weekStartOf(new Date("2026-07-05T13:59:59Z"))).toBe("2026-06-29");
    expect(weekStartOf(new Date("2026-07-05T14:00:00Z"))).toBe("2026-07-06");
  });
});

describe("T-AUSE-08 a week is 169 or 167 hours long across the April and October 2026 changes", () => {
  it("the week of Monday 30 March 2026 has 169 hours (the clocks go back on 5 April)", () => {
    const { from, to } = weekBounds("2026-03-30");
    expect(from.toISOString()).toBe("2026-03-29T13:00:00.000Z");
    expect(to.toISOString()).toBe("2026-04-05T14:00:00.000Z");
    expect((to.getTime() - from.getTime()) / HOUR).toBe(169);
  });

  it("the week of Monday 28 September 2026 has 167 hours (the clocks go forward on 4 October)", () => {
    const { from, to } = weekBounds("2026-09-28");
    expect(from.toISOString()).toBe("2026-09-27T14:00:00.000Z");
    expect(to.toISOString()).toBe("2026-10-04T13:00:00.000Z");
    expect((to.getTime() - from.getTime()) / HOUR).toBe(167);
  });

  it("an ordinary week has 168 hours, and each week's end is the next week's start", () => {
    const { from, to } = weekBounds("2026-11-30");
    expect((to.getTime() - from.getTime()) / HOUR).toBe(168);
    expect(weekBounds(addWeeks("2026-11-30", 1)).from.getTime()).toBe(to.getTime());
  });

  it("an instant on each side of the change is in the week the Canberra clock says", () => {
    expect(weekStartOf(new Date("2026-04-05T13:59:59Z"))).toBe("2026-03-30");
    expect(weekStartOf(new Date("2026-04-05T14:00:00Z"))).toBe("2026-04-06");
    expect(weekStartOf(new Date("2026-10-04T12:59:59Z"))).toBe("2026-09-28");
    expect(weekStartOf(new Date("2026-10-04T13:00:00Z"))).toBe("2026-10-05");
  });
});

describe("T-AUSE-08 moving by weeks and the week shift", () => {
  it("adds whole weeks to a Monday, backwards too", () => {
    expect(addWeeks("2026-11-30", 1)).toBe("2026-12-07");
    expect(addWeeks("2026-11-30", -2)).toBe("2026-11-16");
    expect(addWeeks("2026-12-28", 1)).toBe("2027-01-04");
  });

  it("the week shift is run week minus pack week, in whole weeks", () => {
    expect(weekShiftBetween("2026-11-30", "2026-11-30")).toBe(0);
    expect(weekShiftBetween("2026-11-30", "2026-12-14")).toBe(2);
    expect(weekShiftBetween("2026-11-30", "2026-11-16")).toBe(-2);
  });
});
