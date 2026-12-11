// The week maths of F-034 (data-model.md §5.1 and §5.1a), in one place for the backend, the records mock and the
// generator. A week runs from Monday 00:00 to the next Monday 00:00 on a Canberra clock (`Australia/Sydney`), so it is
// 167, 168 or 169 hours long across a daylight-saving change. A week is named by its Monday as "YYYY-MM-DD".
import { addDaysTo, canberraDateOf } from "../commitment-rules/canberra-date";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;
const MONDAY = 1;
// Canberra is 10 or 11 hours ahead of UTC, so its midnight is the UTC midnight minus one of these.
const CANBERRA_OFFSETS_HOURS = [10, 11];

/** The Monday (as "YYYY-MM-DD") of the Canberra week that holds this instant. */
export function weekStartOf(instant: Date): string {
  const today = canberraDateOf(instant);
  // 0 is Sunday in JavaScript; a Sunday belongs to the week that began six days earlier.
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDaysTo(today, -((weekday - MONDAY + DAYS_PER_WEEK) % DAYS_PER_WEEK));
}

/** A Monday moved by whole weeks, backwards when `weeks` is negative. */
export function addWeeks(weekStart: string, weeks: number): string {
  return addDaysTo(weekStart, weeks * DAYS_PER_WEEK);
}

// The instant at which the Canberra clock reads 00:00 on this date: the one candidate that is the first instant of it.
function canberraMidnightOf(date: string): Date {
  const utcMidnight = Date.parse(`${date}T00:00:00Z`);
  for (const hours of CANBERRA_OFFSETS_HOURS) {
    const candidate = new Date(utcMidnight - hours * 60 * 60 * 1000);
    const justBefore = new Date(candidate.getTime() - 1);
    if (canberraDateOf(candidate) === date && canberraDateOf(justBefore) !== date) return candidate;
  }
  throw new Error(`No Canberra midnight found for ${date}`);
}

/** The first instant of the week and the first instant of the next one (half-open: `from` in, `to` out). */
export function weekBounds(weekStart: string): { from: Date; to: Date } {
  return { from: canberraMidnightOf(weekStart), to: canberraMidnightOf(addWeeks(weekStart, 1)) };
}

/** Run week minus pack week, in whole weeks (§5.1a): how far the usage seed moves. */
export function weekShiftBetween(packWeekStart: string, runWeekStart: string): number {
  const days = (Date.parse(`${runWeekStart}T00:00:00Z`) - Date.parse(`${packWeekStart}T00:00:00Z`)) / MILLISECONDS_PER_DAY;
  return Math.round(days / DAYS_PER_WEEK);
}
