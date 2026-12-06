// F-050 T029 (FR-057, R-15): whole Canberra calendar days from one date to another, for the "Days since last contact" tile.
import { describe, expect, it } from "vitest";
import { daysSince } from "./date-time";

describe("daysSince", () => {
  it("fr_057 counts whole Canberra days between two dates", () => {
    expect(daysSince("2026-11-27", "2026-12-01T01:00:00.000Z")).toBe(4);
  });

  it("fr_057 is 0 on the same Canberra day, even when the instants fall on different UTC days", () => {
    // 2026-11-30T20:00Z is 7:00 am on 1 Dec in Canberra (daylight saving), the same day as 2026-12-01T03:00Z.
    expect(daysSince("2026-11-30T20:00:00.000Z", "2026-12-01T03:00:00.000Z")).toBe(0);
  });

  it("fr_057 is never negative: a date after now counts as 0", () => {
    expect(daysSince("2026-12-05", "2026-12-01T01:00:00.000Z")).toBe(0);
  });
});
