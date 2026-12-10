// The checks on a new value of a setting that is not an access setting (F-021 CR-F021-02 part C). Pure.
// Today one setting is here: `commitment.reminders`, the days on which a commitment reminder is due (FR-013). The rules
// are those of specs/021-commitments-and-obligations/contracts/reminder-schedule.schema.json; a test holds the two to
// the same answer. Only the hub administrator may change it; `decideSettingsChange` decides that and then calls this.

/** The key of the setting row that holds the schedule. */
export const COMMITMENT_REMINDERS_KEY = "commitment.reminders";

const MAX_OFFSETS = 10;
/** A reminder is never due earlier than 60 days before the due date, nor after it (those are the overdue ones). */
const EARLIEST_OFFSET_DAYS = -60;
const LATEST_OFFSET_DAYS = 0;
const MAX_OVERDUE_EVERY_DAYS = 28;
const MEMBERS = ["offsetsDays", "overdueEveryDays"];

export type SettingValueCheck =
  | { kind: "complete" }
  | { kind: "invalid"; field: string };

const invalid = (field: string): SettingValueCheck => ({ kind: "invalid", field });

function isOffset(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= EARLIEST_OFFSET_DAYS && (value as number) <= LATEST_OFFSET_DAYS;
}

function areOffsetsValid(offsets: unknown): boolean {
  return Array.isArray(offsets) && offsets.length <= MAX_OFFSETS && offsets.every(isOffset) && new Set(offsets).size === offsets.length;
}

function isOverdueInterval(value: unknown): boolean {
  return value === null || (Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_OVERDUE_EVERY_DAYS);
}

/** Checks a value of `commitment.reminders`, already parsed from its JSON text. A refusal names the property at fault. */
export function checkCommitmentReminders(value: unknown): SettingValueCheck {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return invalid(COMMITMENT_REMINDERS_KEY);
  const members = Object.keys(value);
  const extra = members.find((member) => !MEMBERS.includes(member));
  if (extra !== undefined) return invalid(extra);
  const { offsetsDays, overdueEveryDays } = value as Record<string, unknown>;
  if (!areOffsetsValid(offsetsDays)) return invalid("offsetsDays");
  if (!isOverdueInterval(overdueEveryDays)) return invalid("overdueEveryDays");
  return { kind: "complete" };
}
