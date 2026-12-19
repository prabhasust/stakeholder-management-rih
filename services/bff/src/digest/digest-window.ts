// F-031 T079 (FR-016, FR-017; data-model section 8, A-15): the digest time, the digest date and the 7-day window of one user's digest.
// The rules live in `packages/data-quality-rules` (one answer for the backend, the job and the page); this file only joins the user's own
// choice of day to the default day and time, which are settings, so a change of setting needs no release.
import { digestTimeOf, digestWindowOf, type DayAndTime, type DigestDay } from "../../../../packages/data-quality-rules";
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";

export const DIGEST_DAYS: readonly DigestDay[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
export const isDigestDay = (value: unknown): value is DigestDay => typeof value === "string" && (DIGEST_DAYS as readonly string[]).includes(value);

export interface DigestMoment {
  digestTime: Date;
  windowStart: Date;
  /** The Canberra date of the digest time: review dates before it are overdue. */
  digestDate: string;
  /** Whether a stored date-time falls in the window, both ends included. A value that is not a date is outside it. */
  inWindow(value: unknown): boolean;
}

/**
 * The digest moment of a user.
 * @param now the clock of this request
 * @param defaults the setting `notification.digest.dayAndTime`: the time of day for everyone, and the day for a user who never chose
 * @param chosenDay the user's own day, when they chose one
 */
export function digestMomentOf(now: Date, defaults: DayAndTime, chosenDay?: string): DigestMoment {
  const choice: DayAndTime = { day: isDigestDay(chosenDay) ? chosenDay : defaults.day, time: defaults.time };
  const digestTime = digestTimeOf(now, choice);
  const window = digestWindowOf(digestTime);
  return {
    digestTime, windowStart: window.from, digestDate: canberraDateOf(digestTime),
    inWindow: (value) => typeof value === "string" && !Number.isNaN(Date.parse(value)) && window.includes(new Date(value)),
  };
}
