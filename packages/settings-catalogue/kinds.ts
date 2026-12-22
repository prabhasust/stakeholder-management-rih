// F-034 (FR-009, FR-010; data-model sections 3 and 4; ADR-F034-03): what a setting is, and the two checks every kind has.
// - `checkedSettingValue` decides whether a value a caller sent may be stored, and gives the text to store.
// - `readStoredSetting` decides whether the text already stored reads for its kind, and gives the value to show.
// The shapes are those of `contracts/setting-definition.schema.json` and the `SettingValue` of `admin-bff.openapi.yaml`.
// Pure: no store, no clock. Shared by the backend (which checks) and the tests; the browser checks with the limits the backend sends.

export type SettingKind = "days" | "months" | "minutes" | "day-and-time" | "channel" | "percentage" | "list" | "fixed-text" | "whole-number" | "on-off";

export const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
export interface DayAndTime { day: (typeof WEEKDAYS)[number]; time: string }

export type SettingValue = number | string | boolean | DayAndTime | number[] | string[];

export interface SettingLimits {
  min?: number;
  max?: number;
  /** Channel codes a value may be. */
  allowed?: string[];
  /** Channel codes refused for this key although they are allowed for the kind. */
  refused?: string[];
  minItems?: number;
  maxItems?: number;
  itemKind?: "days" | "text";
  itemMin?: number;
  itemMax?: number;
  maxLength?: number;
}

/** One setting the hub administrator sees (schema `setting-definition.schema.json`). */
export interface SettingDefinition {
  key: string;
  name: string;
  description: string;
  kind: SettingKind;
  unit: string;
  limits: SettingLimits;
  fsDefault: SettingValue;
  change: "here" | "read-only";
  readOnlyReason?: string;
  /** Notification defaults only: false for the one a user may not mute. */
  userMayMute?: boolean;
  /**
   * F-032 (CR-F032-07): an extra check on a `fixed-text` value, for a setting whose text has a shape (JSON, or
   * placeholders only). Runs after the length and character checks; absent for every other setting.
   */
  textCheck?: (text: string) => boolean;
  ownedBy: string;
}

export type CheckedValue = { ok: true; value: SettingValue; text: string } | { ok: false };
export type ReadValue = { ok: true; value: SettingValue } | { ok: false };

/** `srih_setting.value` holds at most this many characters (F-005). */
export const MAX_STORED_CHARACTERS = 4000;
const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
// Tab, line feed and carriage return are allowed; every other control character is not (data-model section 1).
const DISALLOWED_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const MAX_STORED_TEXT_ITEM = 2000;
// F-031 CR-F031-07: eight, so a person's completeness list can name every field allowed for a person.
const MAX_STORED_ITEMS = 8;

const isInteger = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value);
const isPlainText = (value: unknown, min: number, max: number): value is string =>
  typeof value === "string" && value.length >= min && value.length <= max && !DISALLOWED_CONTROL.test(value);
const isDayAndTime = (value: unknown): value is DayAndTime => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value).sort();
  const { day, time } = value as Record<string, unknown>;
  return keys.length === 2 && keys[0] === "day" && keys[1] === "time" && (WEEKDAYS as readonly string[]).includes(day as string) && typeof time === "string" && TIME.test(time);
};

/** Whether a list holds only distinct whole numbers in a range. */
const distinctIntegers = (items: unknown[], min: number, max: number): items is number[] =>
  items.every((item) => isInteger(item) && item >= min && item <= max) && new Set(items).size === items.length;

/**
 * F-045 CR-F045-05: whether a list setting names an item its `allowed` list does not hold. A list with no `allowed` limit allows any item, as before.
 * Apart from the other limits so a door can tell this refusal (which it logs) from a list that is only too long.
 */
export function holdsItemOutsideAllowed(definition: SettingDefinition, sent: unknown): boolean {
  const { allowed } = definition.limits;
  return definition.kind === "list" && allowed !== undefined && Array.isArray(sent) && sent.some((item) => typeof item !== "string" || !allowed.includes(item));
}

function checkedList(definition: SettingDefinition, sent: unknown): SettingValue | undefined {
  const { minItems = 1, maxItems = MAX_STORED_ITEMS, itemKind, itemMin = 0, itemMax = 1000 } = definition.limits;
  if (!Array.isArray(sent) || sent.length < minItems || sent.length > maxItems) return undefined;
  if (holdsItemOutsideAllowed(definition, sent)) return undefined;
  if (itemKind === "days") return distinctIntegers(sent, itemMin, itemMax) ? sent : undefined;
  if (!sent.every((item) => isPlainText(item, itemMin, itemMax))) return undefined;
  // F-031 CR-F031-07: when the definition names the codes a text item may be, each item is one of them, and none twice.
  const { allowed } = definition.limits;
  if (allowed !== undefined && !(sent.every((item) => allowed.includes(item as string)) && new Set(sent).size === sent.length)) return undefined;
  return sent as string[];
}

/** The value in the form of its kind when it passes the definition's limits; undefined when it does not. */
function checkedValueOf(definition: SettingDefinition, sent: unknown): SettingValue | undefined {
  const { kind, limits } = definition;
  switch (kind) {
    case "days": case "months": case "minutes": case "percentage": case "whole-number":
      return isInteger(sent) && sent >= (limits.min ?? 0) && sent <= (limits.max ?? 1000) ? sent : undefined;
    case "channel":
      return typeof sent === "string" && (limits.allowed ?? []).includes(sent) && !(limits.refused ?? []).includes(sent) ? sent : undefined;
    case "fixed-text":
      return isPlainText(sent, 1, limits.maxLength ?? 0) && (definition.textCheck?.(sent) ?? true) ? sent : undefined;
    case "on-off":
      return typeof sent === "boolean" ? sent : undefined;
    case "day-and-time":
      return isDayAndTime(sent) ? { day: sent.day, time: sent.time } : undefined;
    case "list":
      return checkedList(definition, sent);
  }
}

/** Storing a list of days before the due date as F-021's schedule (A-T015-01): the same days, as offsets from the due date. */
const REMINDER_KEY = "commitment.reminders";
const DEFAULT_OVERDUE_STEP = 7;

function reminderText(days: number[], currentText: string | undefined): string {
  const current = currentText === undefined ? undefined : readReminderObject(currentText);
  return JSON.stringify({ offsetsDays: days.map((day) => -day), overdueEveryDays: current?.overdueEveryDays ?? DEFAULT_OVERDUE_STEP });
}

function readReminderObject(text: string): { daysBefore: number[]; overdueEveryDays: number | null } | undefined {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return undefined; }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return undefined;
  const { offsetsDays, overdueEveryDays } = parsed as Record<string, unknown>;
  if (Object.keys(parsed).length !== 2 || !Array.isArray(offsetsDays) || !distinctIntegers(offsetsDays, -60, 0)) return undefined;
  if (overdueEveryDays !== null && !(isInteger(overdueEveryDays) && overdueEveryDays >= 1 && overdueEveryDays <= 28)) return undefined;
  // `0 - offset`, not `-offset`: the day itself must read 0, not -0.
  return { daysBefore: offsetsDays.map((offset) => 0 - offset), overdueEveryDays: overdueEveryDays as number | null };
}

/** The text to store for a value. */
function storedTextOfValue(definition: SettingDefinition, value: SettingValue, currentText: string | undefined): string {
  if (definition.key === REMINDER_KEY) return reminderText(value as number[], currentText);
  switch (definition.kind) {
    case "day-and-time": case "list": return JSON.stringify(value);
    default: return String(value);
  }
}

/**
 * A value a caller sent, checked against the definition. `currentText` is the text now stored, for the one setting whose
 * stored form holds more than the value shown (the reminders keep their overdue step).
 */
export function checkedSettingValue(definition: SettingDefinition, sent: unknown, currentText?: string): CheckedValue {
  if (definition.change !== "here") return { ok: false };
  const value = checkedValueOf(definition, sent);
  if (value === undefined) return { ok: false };
  const text = storedTextOfValue(definition, value, currentText);
  return text.length <= MAX_STORED_CHARACTERS ? { ok: true, value, text } : { ok: false };
}

/** The text a value is stored as, for a value already known to pass. */
export const storedTextOf = (definition: SettingDefinition, value: SettingValue, currentText?: string): string => storedTextOfValue(definition, value, currentText);

function parsedJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return undefined; }
}

function readList(definition: SettingDefinition, text: string): ReadValue {
  const parsed = parsedJson(text);
  if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > MAX_STORED_ITEMS) return { ok: false };
  if (definition.limits.itemKind === "days") return parsed.every(isInteger) ? { ok: true, value: parsed as number[] } : { ok: false };
  return parsed.every((item) => typeof item === "string" && item.length >= 1 && item.length <= MAX_STORED_TEXT_ITEM) ? { ok: true, value: parsed as string[] } : { ok: false };
}

/**
 * The value in stored text, or `ok: false` when the text does not read for the kind. Limits are not applied: a value stored
 * before a limit was set is still shown, so the administrator can see it and replace it.
 */
export function readStoredSetting(definition: SettingDefinition, text: string): ReadValue {
  if (text.length > MAX_STORED_CHARACTERS) return { ok: false };
  if (definition.key === REMINDER_KEY) {
    const reminders = readReminderObject(text);
    return reminders !== undefined && reminders.daysBefore.length >= 1 && reminders.daysBefore.length <= MAX_STORED_ITEMS ? { ok: true, value: reminders.daysBefore } : { ok: false };
  }
  switch (definition.kind) {
    case "days": case "months": case "minutes": case "percentage": case "whole-number":
      return /^\d{1,4}$/.test(text) ? { ok: true, value: Number(text) } : { ok: false };
    case "channel":
      return (definition.limits.allowed ?? []).includes(text) ? { ok: true, value: text } : { ok: false };
    case "fixed-text":
      return text.length >= 1 ? { ok: true, value: text } : { ok: false };
    case "on-off":
      return text === "true" || text === "false" ? { ok: true, value: text === "true" } : { ok: false };
    case "day-and-time": {
      const parsed = parsedJson(text);
      return isDayAndTime(parsed) ? { ok: true, value: { day: parsed.day, time: parsed.time } } : { ok: false };
    }
    case "list":
      return readList(definition, text);
  }
}
