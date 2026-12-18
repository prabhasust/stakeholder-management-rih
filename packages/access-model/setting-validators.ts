// The checks on a new value of a setting that is not an access setting (F-021 CR-F021-02 part C). Pure.
// `commitment.reminders` is the days on which a commitment reminder is due (FR-013). The rules are those of
// specs/021-commitments-and-obligations/contracts/reminder-schedule.schema.json; a test holds the two to the same
// answer. Only the hub administrator may change it; `decideSettingsChange` decides that and then calls this.
// F-032 (CR-F032-07) adds the notification settings below: their checks, and the readers that fail closed. The rules are
// those of specs/032-notifications/contracts/notification-settings.schema.json; tests/unit/notifications-settings.test.ts
// holds the two to the same answer.
import { BUILT_IN_WORDING, checkWording } from "../notification-rules/wording";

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

// ---- F-032 notification settings (data-model section 6) ----

export const REMINDER_TIMES_KEY = "notification.reminderTimes";
export const RING_FENCED_SCOPES_KEY = "notification.ringFencedScopes";
export const LIST_RETENTION_DAYS_KEY = "notification.listRetentionDays";
export const COUNT_READ_LIMIT_KEY = "notification.countReadLimit";

export interface ReminderTimes { dueInDays: string; dueTomorrow: string; dueToday: string; overdue: string }
const REMINDER_STEPS: Array<keyof ReminderTimes> = ["dueInDays", "dueTomorrow", "dueToday", "overdue"];
const TIME_OF_DAY = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const SCOPE_NAME = /^[a-z][a-z0-9-]{0,49}$/;
const MAX_RING_FENCED_SCOPES = 20;

export const DEFAULT_REMINDER_TIMES: ReminderTimes = { dueInDays: "09:00", dueTomorrow: "09:00", dueToday: "09:00", overdue: "09:00" };
export const DEFAULT_RING_FENCED_SCOPES = ["retail-facing"];
export const DEFAULT_LIST_RETENTION_DAYS = 30;
export const DEFAULT_COUNT_READ_LIMIT = 200;
/** What an unreadable whole number becomes: the most restrictive reading (data-model section 6). */
const FAIL_CLOSED_WHOLE_NUMBER = 1;

function isReminderTimes(value: unknown): value is ReminderTimes {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const times = value as Record<string, unknown>;
  return Object.keys(times).length === REMINDER_STEPS.length && REMINDER_STEPS.every((step) => typeof times[step] === "string" && TIME_OF_DAY.test(times[step] as string));
}

function isScopeList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_RING_FENCED_SCOPES && new Set(value).size === value.length
    && value.every((scope) => typeof scope === "string" && SCOPE_NAME.test(scope));
}

function parsedText(text: string): unknown {
  try { return JSON.parse(text); } catch { return undefined; }
}

/** Whether the text a caller sent for `notification.reminderTimes` is a time for each of the four steps. */
export const isReminderTimesText = (text: string): boolean => isReminderTimes(parsedText(text));
/** Whether the text a caller sent for `notification.ringFencedScopes` is a list of distinct scope names. */
export const isRingFencedScopesText = (text: string): boolean => isScopeList(parsedText(text));
/** Whether the text a caller sent for a wording setting holds approved placeholders only (FR-013). */
export const isWordingText = (text: string): boolean => checkWording(text).ok;

/**
 * What a reader is given: the stored text, `undefined` when no row has been written yet (the default applies), or
 * `null` when the store could not be read (fail closed).
 */
export type StoredSettingText = string | null | undefined;

/** The reminder times, or null for "no reminder" when the stored text cannot be read. */
export function readReminderTimes(text: StoredSettingText): ReminderTimes | null {
  if (text === undefined) return DEFAULT_REMINDER_TIMES;
  const parsed = text === null ? undefined : parsedText(text);
  return isReminderTimes(parsed) ? { dueInDays: parsed.dueInDays, dueTomorrow: parsed.dueTomorrow, dueToday: parsed.dueToday, overdue: parsed.overdue } : null;
}

/** The ring-fenced scopes, or null for "every scope is ring-fenced" when the stored text cannot be read. */
export function readRingFencedScopes(text: StoredSettingText): string[] | null {
  if (text === undefined) return DEFAULT_RING_FENCED_SCOPES;
  const parsed = text === null ? undefined : parsedText(text);
  return isScopeList(parsed) ? parsed : null;
}

/** One kind's wording, or the built-in wording when the stored text cannot be read. */
export function readWording(text: StoredSettingText): string {
  if (text === undefined || text === null) return BUILT_IN_WORDING;
  return checkWording(text).ok ? text : BUILT_IN_WORDING;
}

function readWholeNumber(text: StoredSettingText, whenMissing: number, max: number): number {
  if (text === undefined) return whenMissing;
  if (text === null || !/^\d{1,3}$/.test(text)) return FAIL_CLOSED_WHOLE_NUMBER;
  const value = Number(text);
  return value >= 1 && value <= max ? value : FAIL_CLOSED_WHOLE_NUMBER;
}

/** How many days the in-hub list shows (1 to 90); unreadable gives 1. */
export const readListRetentionDays = (text: StoredSettingText): number => readWholeNumber(text, DEFAULT_LIST_RETENTION_DAYS, 90);
/** The most rows read for the unread count and mark-all-read (1 to 200); unreadable gives 1. */
export const readCountReadLimit = (text: StoredSettingText): number => readWholeNumber(text, DEFAULT_COUNT_READ_LIMIT, 200);
