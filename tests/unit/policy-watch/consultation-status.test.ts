// F-045 T022 (T-LIST-06; FR-003, FR-006): a consultation is Open while its closing time is after the clock and Closed at or after it,
// and its dates show as "27 Nov 2026" and times as "9:00 am" in Canberra time.
import { describe, expect, it } from "vitest";
import { canberraDateText, canberraTimeText, consultationStatusOf } from "../../../services/bff/src/policy-watch/consultation-status";

const CLOSES = "2026-11-27T01:00:00.000Z";

describe("T-LIST-06 consultation status (fr_003)", () => {
  it("fr_003 is Open while the closing time is after the clock", () => {
    expect(consultationStatusOf(CLOSES, new Date("2026-11-27T00:59:59.999Z"))).toBe("open");
    expect(consultationStatusOf(CLOSES, new Date("2026-11-01T00:00:00.000Z"))).toBe("open");
  });

  it("fr_003 a closing time equal to now is Closed", () => {
    expect(consultationStatusOf(CLOSES, new Date(CLOSES))).toBe("closed");
  });

  it("fr_003 is Closed after the closing time", () => {
    expect(consultationStatusOf(CLOSES, new Date("2026-11-27T01:00:00.001Z"))).toBe("closed");
    expect(consultationStatusOf(CLOSES, new Date("2027-03-01T00:00:00.000Z"))).toBe("closed");
  });

  it("fr_003 a closing time that is not a date is Closed, so nothing offers a submission by mistake (fail closed)", () => {
    expect(consultationStatusOf("not a date", new Date(CLOSES))).toBe("closed");
    expect(consultationStatusOf("", new Date(CLOSES))).toBe("closed");
  });
});

describe("T-LIST-06 dates and times in Canberra time (fr_003)", () => {
  it("fr_003 shows a date as 27 Nov 2026", () => {
    expect(canberraDateText(CLOSES)).toBe("27 Nov 2026");
  });

  it("fr_003 shows a time as 9:00 am (daylight time in November is UTC+11)", () => {
    expect(canberraTimeText(CLOSES)).toBe("12:00 pm");
    expect(canberraTimeText("2026-11-26T22:00:00.000Z")).toBe("9:00 am");
  });

  it("fr_003 uses winter time (UTC+10) in July, and changes the date at Canberra midnight, not UTC midnight", () => {
    expect(canberraTimeText("2026-07-01T23:30:00.000Z")).toBe("9:30 am");
    expect(canberraDateText("2026-07-01T23:30:00.000Z")).toBe("2 Jul 2026");
    expect(canberraDateText("2026-11-26T13:30:00.000Z")).toBe("27 Nov 2026");
  });

  it("fr_003 shows midnight as 12:00 am and noon as 12:00 pm", () => {
    expect(canberraTimeText("2026-11-26T13:00:00.000Z")).toBe("12:00 am");
    expect(canberraTimeText("2026-11-27T01:00:00.000Z")).toBe("12:00 pm");
  });

  it("fr_003 gives an empty text for a value that is not a date, never a made-up one", () => {
    expect(canberraDateText("nope")).toBe("");
    expect(canberraTimeText("nope")).toBe("");
  });
});
