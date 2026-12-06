// T020 (F-013 FR-036, TS-27): dates read like "27 Nov 2026" and times are Canberra time, which follows the
// Australia/Sydney daylight-saving rules. In 2026 daylight saving starts at 2:00 am on Sunday 4 October, so a
// 23:00 UTC instant after the change reads one hour later in Canberra than the same UTC time before it.
import { describe, expect, it } from "vitest";
import { formatDate, formatTime } from "../../../apps/web/src/shared/format/date-time";

describe("formatDate (FR-036)", () => {
  it("fr_036 shows a date as day, short month and year: 27 Nov 2026", () => {
    expect(formatDate("2026-11-27T02:00:00Z")).toBe("27 Nov 2026");
  });

  it("fr_036 gives the Canberra date, not the UTC date, for an instant late in the UTC day", () => {
    // 14:30 UTC on 26 Nov is 1:30 am on 27 Nov in Canberra (daylight time, UTC+11).
    expect(formatDate("2026-11-26T14:30:00Z")).toBe("27 Nov 2026");
  });

  it("fr_036 refuses a value that is not a date instead of showing a wrong one", () => {
    expect(() => formatDate("not a date")).toThrow(RangeError);
  });
});

describe("formatTime (FR-036)", () => {
  it("fr_036 shows Canberra standard time (UTC+10) on the day before daylight saving starts", () => {
    // 23:00 UTC on 2 Oct 2026 is 9:00 am on Saturday 3 Oct in Canberra.
    expect(formatTime("2026-10-02T23:00:00Z")).toBe("9:00 am");
  });

  it("fr_036 shows Canberra daylight time (UTC+11) on the day after daylight saving starts", () => {
    // 23:00 UTC on 4 Oct 2026 is 10:00 am on 5 Oct in Canberra.
    expect(formatTime("2026-10-04T23:00:00Z")).toBe("10:00 am");
  });

  it("fr_036 shows an afternoon time with pm", () => {
    expect(formatTime("2026-11-27T02:05:00Z")).toBe("1:05 pm");
  });

  it("fr_036 refuses a value that is not a date instead of showing a wrong one", () => {
    expect(() => formatTime("not a date")).toThrow(RangeError);
  });
});
