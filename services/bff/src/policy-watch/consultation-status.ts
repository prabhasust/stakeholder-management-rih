// F-045 T023 (FR-003, FR-006; T-LIST-06): whether a consultation is open, and how its dates and times are written.
// Pure: no clock of its own (the caller passes the hub's clock) and no store. Dates show as "27 Nov 2026" and times as "9:00 am",
// both in Canberra time (the hub's own zone, FR-003).

export type ConsultationStatus = "open" | "closed";

/** Open while the closing time is after `now`; a closing time equal to `now`, or one that is not a date, is Closed (fail closed). */
export function consultationStatusOf(closesAt: string, now: Date): ConsultationStatus {
  const closes = new Date(closesAt).getTime();
  return Number.isNaN(closes) || closes <= now.getTime() ? "closed" : "open";
}

const CANBERRA = "Australia/Canberra";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The numbers of an instant on the Canberra clock. Undefined for text that is not a date. */
function canberraParts(iso: string): { day: number; month: number; year: number; hour: number; minute: number } | undefined {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return undefined;
  // Numeric parts, put together here, so the text does not change with the ICU version (some write "pm" with a narrow space).
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: CANBERRA, day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts(instant);
  const numberOf = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { day: numberOf("day"), month: numberOf("month"), year: numberOf("year"), hour: numberOf("hour"), minute: numberOf("minute") };
}

/** "27 Nov 2026", or an empty text when the value is not a date. */
export function canberraDateText(iso: string): string {
  const parts = canberraParts(iso);
  return parts === undefined ? "" : `${parts.day} ${MONTHS[parts.month - 1]} ${parts.year}`;
}

/** "9:00 am", or an empty text when the value is not a date. */
export function canberraTimeText(iso: string): string {
  const parts = canberraParts(iso);
  if (parts === undefined) return "";
  const hour = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  return `${hour}:${String(parts.minute).padStart(2, "0")} ${parts.hour < 12 ? "am" : "pm"}`;
}
