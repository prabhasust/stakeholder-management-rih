// T026 (FR-012): the instants a Canberra day starts and ends, which a "from" and a "to" date filter works from.
import { describe, expect, it } from "vitest";
import { startOfCanberraDay, startOfNextCanberraDay } from "../../services/bff/src/interactions/canberra-day";

describe("the Canberra day", () => {
  it("fr_012 starts at 14:00 UTC the day before in winter (10 hours ahead)", () => {
    expect(new Date(startOfCanberraDay("2026-06-01")).toISOString()).toBe("2026-05-31T14:00:00.000Z");
  });

  it("fr_012 starts at 13:00 UTC the day before in summer (11 hours ahead)", () => {
    expect(new Date(startOfCanberraDay("2026-12-01")).toISOString()).toBe("2026-11-30T13:00:00.000Z");
  });

  it("fr_012 is 23 hours long on the day daylight saving starts and 25 on the day it ends", () => {
    const hours = (day: string) => (startOfNextCanberraDay(day) - startOfCanberraDay(day)) / 3_600_000;
    expect(hours("2026-10-04")).toBe(23);
    expect(hours("2026-04-05")).toBe(25);
    expect(hours("2026-07-15")).toBe(24);
  });

  it("fr_012 refuses text that is not a day", () => {
    expect(() => startOfCanberraDay("1 June")).toThrow(RangeError);
  });
});
