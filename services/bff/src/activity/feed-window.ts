// F-035 T013 (FR-001; research R-07): the feed's 30-day window, in Canberra calendar days. An item is listed when its time
// is at or after 00:00 in Canberra on the date 30 days before the request's Canberra date, so a change at any time on the
// 30th day before is listed and one on the 31st day before is not. The clock is passed in, so a test (or a run across
// midnight) can never flake. Pure.
import { addDaysTo, canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";

const WINDOW_DAYS = 30;
const MINUTE = 60_000;
/** Canberra is 11 hours ahead of UTC in summer and 10 in winter. Midnight is one of these two instants. */
const CANBERRA_OFFSETS_HOURS = [11, 10] as const;

/** The instant at which a Canberra calendar date begins (00:00 on a Canberra clock). */
export function canberraMidnightOf(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  for (const offset of CANBERRA_OFFSETS_HOURS) {
    const candidate = new Date(Date.UTC(year, month - 1, day, -offset));
    // The right offset puts the instant on this date, and the minute before it on the day before.
    if (canberraDateOf(candidate) === date && canberraDateOf(new Date(candidate.getTime() - MINUTE)) !== date) return candidate;
  }
  throw new Error(`No Canberra midnight for ${date}`);
}

/** The start of the window for a request made at `now`. */
export function windowStartOf(now: Date): Date {
  return canberraMidnightOf(addDaysTo(canberraDateOf(now), -WINDOW_DAYS));
}

/** Whether an item's time is inside the window. A time that cannot be read is not (fail closed). */
export function isInWindow(occurredOn: string, windowStart: Date): boolean {
  const time = Date.parse(occurredOn);
  return !Number.isNaN(time) && time >= windowStart.getTime();
}
