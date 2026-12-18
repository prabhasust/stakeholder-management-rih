// F-016 T049 (FR-028): a date-time box holds Canberra wall-clock time. These are the two conversions the form uses, at the
// two daylight-saving changes of 2026, where a wall-clock time is missing or happens twice.
import { describe, expect, it } from "vitest";
import { canberraBoxValueOf, instantOfCanberraBoxValue } from "../../apps/web/src/shared/format/date-time";

describe("the date-time box in Canberra time (FR-028)", () => {
  it("fr_028 reads and writes a daylight-time and a standard-time instant", () => {
    expect(canberraBoxValueOf("2026-11-30T13:00:00.000Z")).toBe("2026-12-01T00:00");
    expect(canberraBoxValueOf("2026-06-14T23:00:00.000Z")).toBe("2026-06-15T09:00");
    expect(instantOfCanberraBoxValue("2026-12-01T00:00")).toBe("2026-11-30T13:00:00.000Z");
    expect(instantOfCanberraBoxValue("2026-06-15T09:00")).toBe("2026-06-14T23:00:00.000Z");
  });

  it("fr_028 a time the clocks jump over (4 Oct 2026, 2:30 am) is taken as one hour later", () => {
    expect(instantOfCanberraBoxValue("2026-10-04T02:30")).toBe("2026-10-03T16:30:00.000Z");
    expect(canberraBoxValueOf("2026-10-03T16:30:00.000Z")).toBe("2026-10-04T03:30");
  });

  it("fr_028 a time that happens twice (5 Apr 2026, 2:30 am) is taken as the first of the two", () => {
    expect(instantOfCanberraBoxValue("2026-04-05T02:30")).toBe("2026-04-04T15:30:00.000Z");
  });
});
