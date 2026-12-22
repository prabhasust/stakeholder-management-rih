// The Canberra date of an instant (F-021 data-model.md section 4; ADR-F021-03). Pure.
// "Today" for a commitment is the date on a Canberra clock, which is the `Australia/Sydney` zone: Canberra keeps the same
// time and the same daylight saving. The date changes at Canberra midnight, not at UTC midnight, and a day is 23 or 25
// hours long when the clocks change. Every other rule in this package takes the date this gives, as "YYYY-MM-DD".

const CANBERRA_ZONE = "Australia/Sydney";

// `en-CA` writes a date as year-month-day, but the parts are read by name below so the order never matters.
const CANBERRA_DATE_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: CANBERRA_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});

/** The date on a Canberra clock at this instant, as "YYYY-MM-DD". */
export function canberraDateOf(instant: Date): string {
  const parts = Object.fromEntries(CANBERRA_DATE_PARTS.formatToParts(instant).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * The time on a Canberra clock at this instant, as "HH:MM" on a 24-hour clock (F-032: when a reminder step's time has come).
 * The formatter is made here, not at the top of the file: a top-level `new` cannot be dropped from the web app's first load
 * when nothing there uses it (F-010's budget), and the background job asks for the time once a minute only.
 */
export function canberraTimeOf(instant: Date): string {
  const timeParts = new Intl.DateTimeFormat("en-CA", { timeZone: CANBERRA_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const parts = Object.fromEntries(timeParts.formatToParts(instant).map((part) => [part.type, part.value]));
  return `${parts.hour}:${parts.minute}`;
}

/** A "YYYY-MM-DD" date moved by whole days. Worked out in UTC so no clock or zone is involved. */
export function addDaysTo(date: string, days: number): string {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}
