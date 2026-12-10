// F-021 T013 (TS-14; FR-012, FR-017, FR-019, FR-031; SC-004). Written first: it fails until T014 builds
// `packages/commitment-rules`. The rules are pure: `dueState`, `pinnedGroup` and `boardColumn` for a due date against
// "today" in Canberra (`Australia/Sydney`), and `dueThisWeek` for the Monday-to-Sunday week that holds today.
// ASSUMPTION (T013): the answer key (T025) does not exist yet, so the expectations here are written from the rules of
// data-model.md section 4 at the boundaries the test strategy names. T020 to T026 then check the same rules against the
// key through the doors.
import { describe, expect, it } from "vitest";
import { boardColumn, canberraDateOf, dueState, dueThisWeek, pinnedGroup } from "../../packages/commitment-rules";

/** T, the day of the pack (a Tuesday); every date below is an offset from it. */
const T = "2026-12-01";

/** A date `days` after (or before, if negative) a YYYY-MM-DD date, worked out in UTC so no clock or zone is involved. */
function addDays(date: string, days: number): string {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

describe("TS-14 canberraDateOf: the Canberra date of an instant", () => {
  it.each([
    ["23:59 Canberra the day before T", "2026-11-30T12:59:00Z", "2026-11-30"],
    ["00:01 Canberra on T", "2026-11-30T13:01:00Z", "2026-12-01"],
    ["23:59 Canberra on T", "2026-12-01T12:59:00Z", "2026-12-01"],
    ["00:01 Canberra the day after T", "2026-12-01T13:01:00Z", "2026-12-02"],
  ])("fr_012 %s", (_name, instant, expected) => {
    expect(canberraDateOf(new Date(instant))).toBe(expected);
  });

  // Daylight saving in Canberra: it starts on the first Sunday of October (clocks 02:00 to 03:00, a 23-hour day) and ends
  // on the first Sunday of April (clocks 03:00 to 02:00, a 25-hour day). In 2026 those are 4 October and 5 April.
  it.each([
    ["the last second of 3 Oct, before daylight saving starts", "2026-10-03T13:59:59Z", "2026-10-03"],
    ["the first second of 4 Oct, the 23-hour day", "2026-10-03T14:00:00Z", "2026-10-04"],
    ["the last second of 4 Oct, the 23-hour day", "2026-10-04T12:59:59Z", "2026-10-04"],
    ["the first second of 5 Oct", "2026-10-04T13:00:00Z", "2026-10-05"],
    ["the last second of 4 Apr, before daylight saving ends", "2026-04-04T12:59:59Z", "2026-04-04"],
    ["the first second of 5 Apr, the 25-hour day", "2026-04-04T13:00:00Z", "2026-04-05"],
    ["the last second of 5 Apr, the 25-hour day", "2026-04-05T13:59:59Z", "2026-04-05"],
    ["the first second of 6 Apr", "2026-04-05T14:00:00Z", "2026-04-06"],
  ])("fr_012 %s", (_name, instant, expected) => {
    expect(canberraDateOf(new Date(instant))).toBe(expected);
  });
});

describe("TS-14 dueState (FR-012): overdue before today, due soon from today to today + 7, otherwise none", () => {
  const open = (dueDate: string) => ({ dueDate, status: "open" as const });

  it.each([
    ["T-1", -1, "overdue"],
    ["T (due today is due soon, not overdue)", 0, "due-soon"],
    ["T+7", 7, "due-soon"],
    ["T+8", 8, "none"],
    ["T+60", 60, "none"],
    ["T-60", -60, "overdue"],
  ])("fr_012 an open commitment due %s is %s", (_name, offset, expected) => {
    expect(dueState(open(addDays(T, offset)), T)).toBe(expected);
  });

  it("fr_012 an In progress commitment is judged as an Open one", () => {
    expect(dueState({ dueDate: addDays(T, -1), status: "in-progress" }, T)).toBe("overdue");
    expect(dueState({ dueDate: addDays(T, 7), status: "in-progress" }, T)).toBe("due-soon");
  });

  it.each(["done", "cancelled"] as const)("fr_012 a %s commitment is never overdue or due soon, whatever its date", (status) => {
    for (const offset of [-30, -1, 0, 3, 7, 8]) expect(dueState({ dueDate: addDays(T, offset), status }, T), `${offset}`).toBe("none");
  });

  it("fr_012 the day changes at Canberra midnight, not at UTC midnight", () => {
    const due = open(T);
    // 23:59 Canberra the day before T: T is still two days away from "yesterday" and due soon, not overdue.
    expect(dueState(due, canberraDateOf(new Date("2026-11-30T12:59:00Z")))).toBe("due-soon");
    // 00:01 Canberra the day after T: T has passed.
    expect(dueState(due, canberraDateOf(new Date("2026-12-01T13:01:00Z")))).toBe("overdue");
  });
});

describe("TS-14 pinnedGroup (FR-017): the list's pinned group follows the due state", () => {
  it.each([["overdue", "overdue"], ["due-soon", "due-soon"], ["none", null]] as const)("fr_017 %s is pinned as %s", (state, group) => {
    expect(pinnedGroup(state)).toBe(group);
  });
});

describe("TS-14 boardColumn (FR-019): Overdue, Open, In progress and Done; Cancelled is on none", () => {
  it("fr_019 an overdue commitment is in the Overdue column whatever its open status", () => {
    expect(boardColumn({ dueDate: addDays(T, -1), status: "open" }, T)).toBe("overdue");
    expect(boardColumn({ dueDate: addDays(T, -1), status: "in-progress" }, T)).toBe("overdue");
  });

  it("fr_019 an open commitment that is not overdue is in the column of its status", () => {
    expect(boardColumn({ dueDate: T, status: "open" }, T)).toBe("open");
    expect(boardColumn({ dueDate: addDays(T, 30), status: "in-progress" }, T)).toBe("in-progress");
  });

  it("fr_019 a Done commitment is in Done, even if its date is long past", () => {
    expect(boardColumn({ dueDate: addDays(T, -90), status: "done" }, T)).toBe("done");
  });

  it("fr_019 a Cancelled commitment is on no column", () => {
    expect(boardColumn({ dueDate: addDays(T, -1), status: "cancelled" }, T)).toBeNull();
    expect(boardColumn({ dueDate: addDays(T, 5), status: "cancelled" }, T)).toBeNull();
  });
});

describe("TS-14 dueThisWeek (FR-031): open, due in the Monday-to-Sunday week that holds today", () => {
  // T is Tuesday 1 Dec 2026, so the week is Monday 30 Nov to Sunday 6 Dec.
  it.each([
    ["the Sunday before the week", "2026-11-29", false],
    ["the Monday of the week", "2026-11-30", true],
    ["T itself", T, true],
    ["the Sunday of the week", "2026-12-06", true],
    ["the Monday after the week", "2026-12-07", false],
  ])("fr_031 an open commitment due on %s: %s", (_name, dueDate, expected) => {
    expect(dueThisWeek({ dueDate, status: "open" }, T)).toBe(expected);
  });

  it("fr_031 an overdue commitment of this week still counts, an earlier week's does not (P-05)", () => {
    expect(dueThisWeek({ dueDate: "2026-11-30", status: "open" }, T)).toBe(true);
    expect(dueThisWeek({ dueDate: "2026-11-27", status: "in-progress" }, T)).toBe(false);
  });

  it("fr_031 a Done or Cancelled commitment never counts", () => {
    expect(dueThisWeek({ dueDate: T, status: "done" }, T)).toBe(false);
    expect(dueThisWeek({ dueDate: T, status: "cancelled" }, T)).toBe(false);
  });

  it("fr_031 when today is a Sunday, the week is the one that ends today", () => {
    expect(dueThisWeek({ dueDate: "2026-12-01", status: "open" }, "2026-12-06")).toBe(true);
    expect(dueThisWeek({ dueDate: "2026-12-07", status: "open" }, "2026-12-06")).toBe(false);
  });
});
