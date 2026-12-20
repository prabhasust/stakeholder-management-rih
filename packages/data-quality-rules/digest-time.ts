// The digest time, week and window (F-031 FR-016, FR-017; data-model.md section 8; A-15). Pure.
// Everything is read on a Canberra clock (`Australia/Sydney`), so 07:00 stays 07:00 on the weekends the clocks change.
import { addDaysTo, canberraDateOf } from "../commitment-rules/canberra-date";

export type DigestDay = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
export interface DayAndTime {
  day: DigestDay;
  time: string; // "HH:MM"
}

const DAYS: readonly DigestDay[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const ZONE = "Australia/Sydney";
const OFFSET_PARTS = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, timeZoneName: "longOffset" });

/** The zone's offset from UTC at an instant, in minutes (660 in summer, 600 in winter). */
function canberraOffsetMinutes(instant: Date): number {
  const name = OFFSET_PARTS.formatToParts(instant).find((part) => part.type === "timeZoneName")?.value ?? "GMT";
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  if (match === null) return 0;
  return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]));
}

/** The instant at which a Canberra clock shows this date and "HH:MM". */
function instantOfCanberraTime(date: string, time: string): Date {
  const asIfUtc = new Date(`${date}T${time}:00Z`).getTime();
  // Take the offset at a first guess, then again at the corrected instant, so a time near a change comes out right.
  const first = asIfUtc - canberraOffsetMinutes(new Date(asIfUtc)) * 60_000;
  return new Date(asIfUtc - canberraOffsetMinutes(new Date(first)) * 60_000);
}

function weekdayOf(date: string): DigestDay {
  return DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

/** The latest moment, not after `now`, at which a Canberra clock shows the user's day and time. */
export function digestTimeOf(now: Date, choice: DayAndTime): Date {
  let date = canberraDateOf(now);
  // At most 7 days back finds the day; one more is never needed because that day's time is then in the past.
  for (let back = 0; back <= 7; back += 1) {
    if (weekdayOf(date) === choice.day) {
      const candidate = instantOfCanberraTime(date, choice.time);
      if (candidate.getTime() <= now.getTime()) return candidate;
    }
    date = addDaysTo(date, -1);
  }
  throw new Error(`No digest time found for ${choice.day} ${choice.time}`);
}

/** The ISO week, "YYYY-Www", of the Canberra date of the digest time. */
export function digestWeekOf(digestTime: Date): string {
  const date = new Date(`${canberraDateOf(digestTime)}T00:00:00Z`);
  // ISO weeks belong to the year of their Thursday.
  const dayOfWeek = date.getUTCDay() === 0 ? 7 : date.getUTCDay();
  date.setUTCDate(date.getUTCDate() + 4 - dayOfWeek);
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((date.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export interface DigestWindow {
  from: Date;
  to: Date;
  includes(instant: Date): boolean;
}

/**
 * The window of a digest: 7 Canberra days back to the digest time, both ends included. It keeps the same local time,
 * so across a daylight-saving change the window is 167 or 169 hours long, not 168.
 * ASSUMPTION: "7 days" means 7 calendar days on the Canberra clock (A-15 does not say); a record changed just inside
 * either end is the only case the choice could change.
 */
export function digestWindowOf(digestTime: Date): DigestWindow {
  const localTime = digestTimeOnCanberraClock(digestTime);
  const from = instantOfCanberraTime(addDaysTo(canberraDateOf(digestTime), -7), localTime);
  return {
    from,
    to: digestTime,
    includes: (instant) => instant.getTime() >= from.getTime() && instant.getTime() <= digestTime.getTime(),
  };
}

const CLOCK_PARTS = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function digestTimeOnCanberraClock(instant: Date): string {
  return CLOCK_PARTS.format(instant);
}
