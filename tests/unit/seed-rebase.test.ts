// Re-basing seed dates for FR-033, SYN-TIM-01, SYN-SEED-03 and US4-2 (TS-PACK-04).
import { describe, expect, it } from "vitest";
import { rebaseSeedDates } from "../../mocks/shared/seed-rebase";

describe("F-008 seed date re-basing", () => {
  const runStart = new Date("2030-03-04T10:00:00.000Z");

  it("SYN-SEED-03: a record's offset in minutes from T becomes a date from the run's T", () => {
    const [before, after] = rebaseSeedDates(
      [{ itemId: "AUDIT-001", dateOffset: -90 }, { itemId: "AUDIT-002", dateOffset: 15 }],
      runStart,
    );

    expect(before.date).toBe("2030-03-04T08:30:00.000Z");
    expect(after.date).toBe("2030-03-04T10:15:00.000Z");
  });

  it("SYN-TIM-01: the same offsets re-based at two different starts give different dates, one day apart", () => {
    const records = [{ itemId: "AUDIT-001", dateOffset: -60 }];
    const nextDay = new Date(runStart.getTime() + 24 * 60 * 60 * 1000);

    const [first] = rebaseSeedDates(records, runStart);
    const [second] = rebaseSeedDates(records, nextDay);

    expect(Date.parse(second.date as string) - Date.parse(first.date as string)).toBe(24 * 60 * 60 * 1000);
  });

  it("FR-033: a record with no offset is returned as it was, and the input is not changed", () => {
    const input = [{ itemId: "LABEL-001" }, { itemId: "AUDIT-003", dateOffset: 0 }];

    const output = rebaseSeedDates(input, runStart);

    expect(output[0]).toEqual({ itemId: "LABEL-001" });
    expect(output[1].date).toBe("2030-03-04T10:00:00.000Z");
    expect(input[1]).toEqual({ itemId: "AUDIT-003", dateOffset: 0 });
  });

  it("FR-033: an offset that is not a whole number of minutes is refused", () => {
    expect(() => rebaseSeedDates([{ itemId: "AUDIT-004", dateOffset: 1.5 }], runStart)).toThrow(/dateOffset/);
  });
});
