// The Canberra calendar day a person filters a timeline by (F-016 FR-012; data-model section 4). "From 1 Jun" means from
// midnight at the start of 1 June in Canberra, and "to 30 Nov" means up to the end of 30 November there, so the instant of
// each day's start depends on daylight saving. Canberra keeps the same time as Sydney ("Australia/Sydney").
const CANBERRA = "Australia/Sydney";
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

const wallClock = new Intl.DateTimeFormat("en-AU", {
  timeZone: CANBERRA, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

/** How far ahead of UTC Canberra is at one instant, in milliseconds (10 or 11 hours). */
function offsetAt(instant: number): number {
  const parts = Object.fromEntries(wallClock.formatToParts(new Date(instant)).map((part) => [part.type, part.value]));
  const asIfUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  return asIfUtc - Math.floor(instant / 1000) * 1000;
}

/**
 * The instant a Canberra day starts, in milliseconds since 1970.
 * @param day "YYYY-MM-DD", already checked by the door
 * @throws RangeError when `day` is not a date
 */
export function startOfCanberraDay(day: string): number {
  return canberraMidnight(midnightIfUtcOf(day));
}

/** The Canberra day, "YYYY-MM-DD", that an instant falls on (F-027: the month a report counts an interaction in). */
export function canberraDayOf(instant: Date): string {
  const parts = Object.fromEntries(wallClock.formatToParts(instant).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** The instant the day after a Canberra day starts: the end of that day, not included. */
export function startOfNextCanberraDay(day: string): number {
  // Counted in milliseconds, not written out as text: the day after 9999-12-31 has no YYYY-MM-DD form.
  return canberraMidnight(midnightIfUtcOf(day) + MILLISECONDS_PER_DAY);
}

function midnightIfUtcOf(day: string): number {
  const match = DAY.exec(day);
  if (match === null) throw new RangeError("A day is written YYYY-MM-DD.");
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function canberraMidnight(midnightIfUtc: number): number {
  // Daylight saving changes at 2 or 3 in the morning, so midnight is never skipped or repeated: two guesses settle it.
  const first = midnightIfUtc - offsetAt(midnightIfUtc);
  return midnightIfUtc - offsetAt(first);
}
