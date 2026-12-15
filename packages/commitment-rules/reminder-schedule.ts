// The reminder schedule (F-021 FR-013; ADR-F021-07; contracts/reminder-schedule.schema.json). Pure.
// The setting `commitment.reminders` holds JSON text. This reads it by hand, with the same limits as the schema, so the
// package needs no validator library. A value that does not pass is "unreadable": no reminder is due (FR-016).

export interface ReminderSchedule {
  /** Days from the due date on which a reminder is due: -7 is seven days before, 0 is the day itself. */
  offsetsDays: readonly number[];
  /** While open after the due date, a reminder is due every this many days. null: no overdue reminders. */
  overdueEveryDays: number | null;
}

const MOST_OFFSETS = 10;
const EARLIEST_OFFSET = -60;
const MOST_OVERDUE_STEP = 28;

const isWholeNumberBetween = (value: unknown, low: number, high: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= low && value <= high;

/** The schedule in the setting's text, or null when there is no text, it is not JSON, or it breaks the schema. */
export function readReminderSchedule(text: string | undefined): ReminderSchedule | null {
  if (text === undefined) return null;
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const keys = Object.keys(value).sort();
  if (keys.length !== 2 || keys[0] !== "offsetsDays" || keys[1] !== "overdueEveryDays") return null;
  const { offsetsDays, overdueEveryDays } = value as { offsetsDays: unknown; overdueEveryDays: unknown };
  if (!Array.isArray(offsetsDays) || offsetsDays.length > MOST_OFFSETS) return null;
  if (!offsetsDays.every((offset) => isWholeNumberBetween(offset, EARLIEST_OFFSET, 0))) return null;
  if (new Set(offsetsDays).size !== offsetsDays.length) return null;
  if (overdueEveryDays !== null && !isWholeNumberBetween(overdueEveryDays, 1, MOST_OVERDUE_STEP)) return null;
  return { offsetsDays: offsetsDays as number[], overdueEveryDays };
}
