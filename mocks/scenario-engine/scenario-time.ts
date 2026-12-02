// Scenario times (FR-005, research R5, PD-02, CHK018): "Mon 09:00" is that weekday and time, in Canberra local time
// (Australia/Sydney, daylight saving applied), in the Monday-to-Sunday week that contains T, whatever weekday T is.
const ZONE = "Australia/Sydney";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STEP_TIME = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([01][0-9]|2[0-3]):([0-5][0-9])(?: \+([1-9]|1[0-9]|2[0-6])w)?$/;
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export class ScenarioTimeError extends Error {
  public readonly rule = "invalid-time" as const;
}

interface ParsedStepTime {
  weekday: number;
  hour: number;
  minute: number;
  weeks: number;
}

/** A week offset (`+3w`) is allowed only where the caller says so: closes_at and new_at, never at. */
function parseStepTime(text: string, allowWeeks: boolean): ParsedStepTime {
  const match = STEP_TIME.exec(text);
  if (!match || (match[4] !== undefined && !allowWeeks)) throw new ScenarioTimeError("The time is not a weekday and time in the allowed form.");
  return { weekday: WEEKDAYS.indexOf(match[1]), hour: Number(match[2]), minute: Number(match[3]), weeks: Number(match[4] ?? 0) };
}

/** Minutes from Monday 00:00 of T's week, so two step times (with week offsets) can be compared without a date. */
export function stepTimeOrdinal(text: string): number {
  const parsed = parseStepTime(text, true);
  return parsed.weeks * 7 * 24 * 60 + parsed.weekday * 24 * 60 + parsed.hour * 60 + parsed.minute;
}

const zoneDate = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", weekday: "short" });
const zoneOffset = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, timeZoneName: "longOffset" });

/** Minutes the Canberra clock is ahead of UTC at this instant: 600 or 660. */
function offsetMinutesAt(instantMs: number): number {
  const name = zoneOffset.formatToParts(new Date(instantMs)).find((part) => part.type === "timeZoneName")?.value ?? "GMT";
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  if (!match) return 0;
  return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]));
}

/** The instant a Canberra wall-clock time falls on. Two passes, so a time just after a clock change gets the new offset. */
function instantOfLocalTime(year: number, month: number, day: number, hour: number, minute: number): number {
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const firstGuess = asUtc - offsetMinutesAt(asUtc) * MINUTE;
  return asUtc - offsetMinutesAt(firstGuess) * MINUTE;
}

function isoWithOffset(instantMs: number): string {
  const offset = offsetMinutesAt(instantMs);
  const local = new Date(instantMs + offset * MINUTE).toISOString().slice(0, 16);
  const sign = offset < 0 ? "-" : "+";
  const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0");
  const minutes = String(Math.abs(offset) % 60).padStart(2, "0");
  return `${local}:00${sign}${hours}:${minutes}`;
}

export interface ResolvedTime {
  instant: Date;
  /** ISO 8601 in Canberra local time with its offset, the form the mocks and the run log use. */
  iso: string;
}

/** Maps a step time to an instant, in the Monday-to-Sunday week (plus any week offset) that contains `today`. */
export function resolveStepTime(text: string, today: Date, options: { allowWeeks?: boolean } = {}): ResolvedTime {
  const parsed = parseStepTime(text, options.allowWeeks ?? false);
  const parts = Object.fromEntries(zoneDate.formatToParts(today).map((part) => [part.type, part.value]));
  const todayWeekday = WEEKDAYS.indexOf(String(parts.weekday));
  const mondayAsUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) - todayWeekday);
  // The date is calendar arithmetic on the Canberra date, so a clock change inside the week cannot shift the day.
  const day = new Date(mondayAsUtc + (parsed.weeks * 7 + parsed.weekday) * DAY);
  const instant = instantOfLocalTime(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), parsed.hour, parsed.minute);
  return { instant: new Date(instant), iso: isoWithOffset(instant) };
}
