// How every building block shows a date and a time (F-013 FR-036; FS §9.6): dates read "27 Nov 2026" and times
// read "9:00 am", both in Canberra time. Canberra follows the Australia/Sydney daylight-saving rules, so the
// browser's own time zone never changes what a person sees.

const CANBERRA_TIME_ZONE = "Australia/Sydney";

const DATE_FORMAT = new Intl.DateTimeFormat("en-AU", {
  timeZone: CANBERRA_TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});

const DATE_NUMBERS_FORMAT = new Intl.DateTimeFormat("en-AU", { timeZone: CANBERRA_TIME_ZONE, day: "numeric", month: "numeric", year: "numeric" });

const TIME_FORMAT =new Intl.DateTimeFormat("en-AU", {
  timeZone: CANBERRA_TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** Reads one named part ("day", "hour" and so on) out of a formatted date. */
function partOf(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((part) => part.type === type)?.value ?? "";
}

/**
 * Turns an ISO 8601 instant from the backend into a Date.
 * Throws a RangeError when the text is not a date, so a wrong value is never shown as if it were right.
 */
function toInstant(isoInstant: string): Date {
  const instant = new Date(isoInstant);
  if (Number.isNaN(instant.getTime())) {
    throw new RangeError("The value is not a date and time.");
  }
  return instant;
}

/**
 * The Canberra date of an instant, as "27 Nov 2026".
 * @param isoInstant an ISO 8601 date and time, for example "2026-11-27T02:00:00Z"
 * @throws RangeError when `isoInstant` is not a date
 */
export function formatDate(isoInstant: string): string {
  const parts = DATE_FORMAT.formatToParts(toInstant(isoInstant));
  // Built from parts so the separators are always single spaces, whatever the platform's locale data adds.
  return `${partOf(parts, "day")} ${partOf(parts, "month")} ${partOf(parts, "year")}`;
}

/**
 * The Canberra time of an instant, as "9:00 am" or "1:05 pm", with daylight saving applied.
 * @param isoInstant an ISO 8601 date and time, for example "2026-11-27T02:05:00Z"
 * @throws RangeError when `isoInstant` is not a date
 */
export function formatTime(isoInstant: string): string {
  const parts = TIME_FORMAT.formatToParts(toInstant(isoInstant));
  // Some platforms put a narrow no-break space before "am"; a plain space reads the same everywhere.
  const dayPeriod = partOf(parts, "dayPeriod").toLowerCase();
  return `${partOf(parts, "hour")}:${partOf(parts, "minute")} ${dayPeriod}`;
}

/**
 * The exact Canberra date and time of an instant, as "27 Nov 2026, 11:00 am": what a relative time shows on hover and focus
 * and in its accessible name (F-050 FR-061).
 * @throws RangeError when `isoInstant` is not a date
 */
export function formatDateTime(isoInstant: string): string {
  return `${formatDate(isoInstant)}, ${formatTime(isoInstant)}`;
}

/** The Canberra calendar day of an instant as a whole number of days, so two instants can be counted in days apart. */
function canberraDayNumber(isoInstant: string): number {
  const parts = DATE_NUMBERS_FORMAT.formatToParts(toInstant(isoInstant));
  return Date.UTC(Number(partOf(parts, "year")), Number(partOf(parts, "month")) - 1, Number(partOf(parts, "day"))) / (24 * 60 * 60 * 1000);
}

/**
 * Whole Canberra calendar days from `isoInstant` to `now` ("Days since last contact"). A date after `now` is 0 days.
 * @throws RangeError when either value is not a date
 */
export function daysSince(isoInstant: string, now: string): number {
  return Math.max(0, canberraDayNumber(now) - canberraDayNumber(isoInstant));
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"} ago`;

/**
 * How long before `now` an instant was, in words: "just now", "5 minutes ago", "3 hours ago", "4 days ago", "2 months ago".
 * An instant after `now` reads "just now": the hub never says something is in the past by a negative number.
 * @throws RangeError when either value is not a date
 */
export function formatRelative(isoInstant: string, now: string): string {
  const elapsed = toInstant(now).getTime() - toInstant(isoInstant).getTime();
  if (elapsed < MINUTE) return "just now";
  if (elapsed < HOUR) return plural(Math.floor(elapsed / MINUTE), "minute");
  if (elapsed < DAY) return plural(Math.floor(elapsed / HOUR), "hour");
  if (elapsed < 30 * DAY) return plural(Math.floor(elapsed / DAY), "day");
  if (elapsed < 365 * DAY) return plural(Math.floor(elapsed / (30 * DAY)), "month");
  return plural(Math.floor(elapsed / (365 * DAY)), "year");
}
