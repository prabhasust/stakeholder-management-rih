// Review date rules (F-031 FR-004, FR-005; DEC-F031-15). Pure: dates in, a date or a word out.
// Every date is "YYYY-MM-DD" and "today" is the Canberra date, which the caller gets from `canberraDateOf`.

export type ReviewState = "overdue" | "due-today" | "not-due" | "none";

const lastDayOfMonth = (year: number, monthIndex: number): number => new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

/**
 * The date that is `months` months after `date`: the same day of the month, or the month's last day when that day does
 * not exist there (31 August plus 6 months is 28 February, or 29 in a leap year).
 */
export function nextReviewDateFrom(date: string, months: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const targetYear = target.getUTCFullYear();
  const targetMonth = target.getUTCMonth();
  const targetDay = Math.min(day, lastDayOfMonth(targetYear, targetMonth));
  return new Date(Date.UTC(targetYear, targetMonth, targetDay)).toISOString().slice(0, 10);
}

/**
 * Where a review stands today. A review is due on its date and overdue only from the next day, so a steward is never
 * told "overdue" on the day the review is due. `none` is for a record with no review date (an issue, or a date that
 * could not be set).
 */
export function reviewState(nextReviewDate: string | null, today: string): ReviewState {
  if (nextReviewDate === null) return "none";
  if (nextReviewDate < today) return "overdue";
  if (nextReviewDate === today) return "due-today";
  return "not-due";
}
