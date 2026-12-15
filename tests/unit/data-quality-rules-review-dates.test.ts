// F-031 T014 (TS-08 unit part; FR-004, FR-005; DEC-F031-15): the review date rules. Pure, so every case is a date in and
// a value out. Dates are built from the answer-key anchor T (2026-12-01) where a test needs "today".
import { describe, expect, it } from "vitest";
import { nextReviewDateFrom, reviewState } from "../../packages/data-quality-rules";

const T = "2026-12-01";

describe("nextReviewDateFrom (FR-004, DEC-F031-15)", () => {
  it("adds 6 months for a person or organisation", () => {
    expect(nextReviewDateFrom(T, 6)).toBe("2027-06-01");
  });

  it("adds 3 months for a position", () => {
    expect(nextReviewDateFrom(T, 3)).toBe("2027-03-01");
  });

  it("uses the month's last day when the day does not exist", () => {
    expect(nextReviewDateFrom("2026-08-31", 6)).toBe("2027-02-28");
    expect(nextReviewDateFrom("2027-08-31", 6)).toBe("2028-02-29"); // a leap year
    expect(nextReviewDateFrom("2026-11-30", 3)).toBe("2027-02-28");
  });

  it("carries over the year end", () => {
    expect(nextReviewDateFrom("2026-10-15", 3)).toBe("2027-01-15");
  });
});

describe("reviewState (FR-005)", () => {
  it("is due-today on the date and never overdue on it", () => {
    expect(reviewState(T, T)).toBe("due-today");
  });

  it("is overdue only from the day after", () => {
    expect(reviewState("2026-11-30", T)).toBe("overdue");
    expect(reviewState("2026-01-01", T)).toBe("overdue");
  });

  it("is not-due before the date", () => {
    expect(reviewState("2026-12-02", T)).toBe("not-due");
  });

  it("is none when there is no date", () => {
    expect(reviewState(null, T)).toBe("none");
  });
});
