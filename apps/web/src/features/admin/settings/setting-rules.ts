// The Settings section's rules, in plain functions (F-034 FR-009 to FR-013; admin-area-ui.md section 3): which group a setting is
// in, how its value reads in words, what the editor holds while it is open, and the words that say what to change.
// A value is checked with the same function the backend uses (packages/settings-catalogue/kinds.ts), on the limits the backend
// sent, so the browser and the backend never disagree and a definition no admin code knows still works (FR-012).
import {
  checkedSettingValue, type DayAndTime, type SettingDefinition, type SettingKind, type SettingValue, WEEKDAYS,
} from "../../../../../../packages/settings-catalogue/kinds";
import type { AdminSettingChangeValue, AdminSettingView } from "../api/admin-client";
import { SETTING_WORDS } from "../admin-messages";

/** The definition parts the rules need; a `SettingView` has them all. */
export type SettingShape = Pick<AdminSettingView, "key" | "kind" | "unit" | "limits" | "fsDefault" | "change">;

const asDefinition = (setting: SettingShape): SettingDefinition => ({
  key: setting.key, name: "", description: "", kind: setting.kind as SettingKind, unit: setting.unit, limits: setting.limits as SettingDefinition["limits"],
  fsDefault: setting.fsDefault as SettingValue, change: setting.change, ownedBy: "F-034",
});

export const GROUPS = ["Review and data quality", "Notification defaults", "Success-measure targets", "Lists and AI", "Read only"] as const;
export type SettingGroup = (typeof GROUPS)[number];

/** The group a setting is shown in. A read-only one is always in the last group. */
export function groupOf(setting: Pick<AdminSettingView, "key" | "change">): SettingGroup {
  if (setting.change === "read-only") return "Read only";
  if (setting.key.startsWith("notification.")) return "Notification defaults";
  if (setting.key.startsWith("measure.target.")) return "Success-measure targets";
  if (setting.key.startsWith("review.") || setting.key.startsWith("stale.") || setting.key.startsWith("commitment.")) return "Review and data quality";
  return "Lists and AI";
}

export const CHANNEL_WORDS: Record<string, string> = {
  teams: "Teams", email: "Email", "teams-and-email": "Teams and email", "weekly-digest": "Weekly digest", "daily-teams-summary": "Daily Teams summary", none: "None",
};
const DAY_WORDS = Object.fromEntries(WEEKDAYS.map((day) => [day, `${day[0]!.toUpperCase()}${day.slice(1)}`]));

const isDayAndTime = (value: unknown): value is DayAndTime => typeof value === "object" && value !== null && !Array.isArray(value);

/** A value in words, with its unit: "60 days", "Teams and email", "Monday 07:00 Canberra time". */
export function displayValue(setting: SettingShape, value: unknown): string {
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (typeof value === "number") return setting.unit === "%" ? `${value}%` : setting.unit === "" ? String(value) : `${value} ${setting.unit}`;
  if (typeof value === "string") return setting.kind === "channel" ? (CHANNEL_WORDS[value] ?? value) : value;
  if (isDayAndTime(value)) return `${DAY_WORDS[value.day] ?? value.day} ${value.time} ${setting.unit}`.trim();
  if (Array.isArray(value)) return value.length > 0 && typeof value[0] === "number" ? `${value.join(", ")} ${setting.unit}`.trim() : value.join(" | ");
  return "";
}

/** What the editor holds while it is open. Numbers and days are text, so a half-typed value is kept as typed. */
export type SettingDraft =
  | { type: "text"; text: string }
  | { type: "channel"; code: string }
  | { type: "day-and-time"; day: string; time: string }
  | { type: "on-off"; on: boolean }
  | { type: "list"; items: string[] };

export function draftOf(setting: SettingShape, value: unknown): SettingDraft {
  if (setting.kind === "on-off") return { type: "on-off", on: value === true };
  if (setting.kind === "channel") return { type: "channel", code: typeof value === "string" ? value : "" };
  if (setting.kind === "day-and-time") {
    const read = isDayAndTime(value) ? value : { day: "monday", time: "07:00" };
    return { type: "day-and-time", day: read.day, time: read.time };
  }
  if (setting.kind === "list") return { type: "list", items: Array.isArray(value) ? value.map(String) : [] };
  return { type: "text", text: value === undefined ? "" : String(value) };
}

/** The value a draft stands for, ready to check; undefined when a number is not a whole number. */
function candidateOf(setting: SettingShape, draft: SettingDraft): unknown {
  const whole = (text: string) => (/^\d{1,6}$/.test(text.trim()) ? Number(text.trim()) : undefined);
  switch (draft.type) {
    case "on-off": return draft.on;
    case "channel": return draft.code;
    case "day-and-time": return { day: draft.day, time: draft.time };
    case "list": return (setting.limits.itemKind === "days" ? draft.items.map(whole) : draft.items);
    case "text": return setting.kind === "fixed-text" ? draft.text : whole(draft.text);
  }
}

/** The words that say what to enter for a setting: its kind and its limits. */
export function limitWords(setting: SettingShape): string {
  const { min = 0, max = 0, minItems = 1, maxItems = 5, itemMin = 0, itemMax = 0, maxLength = 0 } = setting.limits;
  switch (setting.kind) {
    case "days": case "months": case "minutes": return `Enter a whole number of ${setting.kind} from ${min} to ${max}.`;
    case "percentage": return min === max ? SETTING_WORDS.useTarget : `Enter a whole number from ${min} to ${max}.`;
    case "whole-number": return `Enter a whole number from ${min} to ${max}.`;
    case "channel": return "Choose one of the options.";
    case "day-and-time": return "Choose a day and a time from 00:00 to 23:59, Canberra time.";
    case "fixed-text": return `Enter text of 1 to ${maxLength} characters.`;
    case "on-off": return "Choose On or Off.";
    // A list with a fixed set of allowed items (the watch's approved sources) says which ones, in the words of UI-F045-09.
    case "list": return setting.limits.allowed !== undefined ? SETTING_WORDS.sourceNotApproved : setting.limits.itemKind === "days"
      ? `Enter ${minItems} to ${maxItems} different whole numbers of days, each from ${itemMin} to ${itemMax}.`
      : `Enter ${minItems} to ${maxItems} items, each of ${itemMin} to ${itemMax} characters.`;
  }
}

/** The value to send for a draft, or the words that say what is wrong with it. */
export function checkedDraft(setting: SettingShape, draft: SettingDraft): { ok: true; value: AdminSettingChangeValue } | { ok: false; words: string } {
  const checked = checkedSettingValue(asDefinition(setting), candidateOf(setting, draft));
  return checked.ok ? { ok: true, value: checked.value as AdminSettingChangeValue } : { ok: false, words: limitWords(setting) };
}

/** Whether the setting is one that a user may mute, as a sentence; only a notification default says it. */
export const muteWords = (setting: Pick<AdminSettingView, "userMayMute">): string | undefined =>
  setting.userMayMute === undefined ? undefined : `Users can mute this: ${setting.userMayMute ? "Yes" : "No"}`;
