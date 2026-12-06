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

const TIME_FORMAT = new Intl.DateTimeFormat("en-AU", {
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
