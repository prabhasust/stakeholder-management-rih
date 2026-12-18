// F-014 tests: a date of the pack (the register answer key or the records seed) as the started system shows it.
// The records mock moves every date of the seed by the days between the pack's day T (`calendarAnchorT`) and the day
// it was started (mocks/record-store/store.ts, SYN-TIM-01), so an expected date is moved the same way before it is
// compared. Used by the Vitest suites (through register-doors.ts) and by the browser specs.
// The day it was started is the Canberra day (canberraDateOf, F-021), a day ahead of the UTC day for part of each day,
// so the run day is read on a Canberra clock here too.
import { readFileSync } from "node:fs";
import { canberraDateOf } from "../../packages/commitment-rules/canberra-date";

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** `keyDate` moved to the run day, as "YYYY-MM-DD"; `null` stays `null`. */
export function onRunDay(keyDate: string | null, runDay: Date = new Date()): string | null {
  if (keyDate === null) return null;
  const anchor = Date.parse((JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { calendarAnchorT: string }).calendarAnchorT);
  const day = Date.parse(canberraDateOf(runDay));
  const days = Math.round((day - anchor) / MILLISECONDS_PER_DAY);
  return new Date(Date.parse(keyDate) + days * MILLISECONDS_PER_DAY).toISOString().slice(0, 10);
}
