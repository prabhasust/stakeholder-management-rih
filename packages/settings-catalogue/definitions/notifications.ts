// F-034 data-model section 4 (FR-011): the channel each kind of notification uses for a user with no choice of their own, and
// the weekly digest's day and time. A user's own choice, including a mute, is F-032's and is never touched here.
import {
  COUNT_READ_LIMIT_KEY, DEFAULT_COUNT_READ_LIMIT, DEFAULT_LIST_RETENTION_DAYS, DEFAULT_REMINDER_TIMES, DEFAULT_RING_FENCED_SCOPES,
  LIST_RETENTION_DAYS_KEY, REMINDER_TIMES_KEY, RING_FENCED_SCOPES_KEY, isReminderTimesText, isRingFencedScopesText, isWordingText,
} from "../../access-model/setting-validators";
import type { NotificationKind } from "../../notification-rules/kinds";
import { BUILT_IN_WORDING, WORDING_MAX_LENGTH, wordingSettingKey } from "../../notification-rules/wording";
import type { SettingDefinition } from "../kinds";

const CHANNELS = ["teams", "email", "teams-and-email", "weekly-digest", "daily-teams-summary", "none"];

function channelDefault(key: string, name: string, description: string, fsDefault: string, mayMute = true): SettingDefinition {
  return {
    key: `notification.default.${key}`, name, description, kind: "channel", unit: "", fsDefault, change: "here", ownedBy: "F-034", userMayMute: mayMute,
    // FS 6.17: a risk escalation is never switched off, so "none" is refused for it and no user may mute it.
    limits: { allowed: CHANNELS, ...(mayMute ? {} : { refused: ["none"] }) },
  };
}

// F-032 (CR-F032-07, data-model section 6): five more settings, the wording being one key per kind. The shape of each is
// in specs/032-notifications/contracts/notification-settings.schema.json. The two with a JSON text and the six wordings
// are `fixed-text` with a `textCheck`, so the catalogue's existing kinds and screens need no new kind. A wording key
// spells the kind in camel case because F-034's key pattern allows no hyphen (`wordingSettingKey`).
const NOTIFICATION_KINDS_FOR_WORDING = [
  ["commitment-reminder", "Commitment reminder"], ["position-submitted", "Position waiting for approval"],
  ["position-approved", "Position approved"], ["position-returned", "Position returned"],
  ["risk-escalated", "Risk escalation"], ["owner-changed", "Relationship owner changed"],
] as const;

const wordingDefinition = (kind: NotificationKind, kindWords: string): SettingDefinition => ({
  key: wordingSettingKey(kind), name: `Wording: ${kindWords}`,
  description: "The text of this notification in the in-hub list, built only of the placeholders {whatHappened}, {recordKind}, {date} and {title}, separated by single spaces. The Teams message never uses it (FR-013).",
  kind: "fixed-text", unit: "", limits: { maxLength: WORDING_MAX_LENGTH }, fsDefault: BUILT_IN_WORDING, change: "here", ownedBy: "F-032", textCheck: isWordingText,
});

const F032_DEFINITIONS: SettingDefinition[] = [
  {
    key: REMINDER_TIMES_KEY, name: "Commitment reminder times",
    description: "The time of day each reminder step is sent, in the hub's time zone: {\"dueInDays\":\"HH:MM\",\"dueTomorrow\":\"HH:MM\",\"dueToday\":\"HH:MM\",\"overdue\":\"HH:MM\"} (FR-016).",
    kind: "fixed-text", unit: "time of day", limits: { maxLength: 200 }, fsDefault: JSON.stringify(DEFAULT_REMINDER_TIMES), change: "here", ownedBy: "F-032", textCheck: isReminderTimesText,
  },
  {
    key: RING_FENCED_SCOPES_KEY, name: "Ring-fenced scopes for Teams",
    description: "A list of scope names, such as [\"retail-facing\"]. A record in one of these scopes gives an in-hub entry only and no Teams message (FR-010).",
    kind: "fixed-text", unit: "scope names", limits: { maxLength: 1100 }, fsDefault: JSON.stringify(DEFAULT_RING_FENCED_SCOPES), change: "here", ownedBy: "F-032", textCheck: isRingFencedScopesText,
  },
  ...NOTIFICATION_KINDS_FOR_WORDING.map(([kind, kindWords]) => wordingDefinition(kind, kindWords)),
  {
    key: LIST_RETENTION_DAYS_KEY, name: "Notification list shows the last (days)",
    description: "How many days of notifications the in-hub list shows. Older ones are hidden from the list, never deleted.",
    kind: "days", unit: "days", limits: { min: 1, max: 90 }, fsDefault: DEFAULT_LIST_RETENTION_DAYS, change: "here", ownedBy: "F-032",
  },
  {
    key: COUNT_READ_LIMIT_KEY, name: "Most rows read for the unread count",
    description: "The most unread notifications read when counting and when marking all as read.",
    kind: "whole-number", unit: "rows", limits: { min: 1, max: 200 }, fsDefault: DEFAULT_COUNT_READ_LIMIT, change: "here", ownedBy: "F-032",
  },
];

export const NOTIFICATION_DEFINITIONS: SettingDefinition[] = [
  channelDefault("commitmentDue", "Commitment due soon or overdue", "How a commitment owner is told a commitment is due soon or overdue (FS-NOT-01).", "teams-and-email"),
  channelDefault("positionSubmitted", "Position submitted for approval", "How an approver is told a position is waiting (FS-NOT-02).", "teams"),
  channelDefault("positionDecided", "Position approved or returned", "How an author is told a position was approved or returned (FS-NOT-03).", "teams"),
  channelDefault("riskEscalated", "Risk escalated", "How the people a risk is escalated to are told. It cannot be switched off or muted (FS-NOT-04).", "teams-and-email", false),
  channelDefault("reviewOverdue", "Review overdue", "How an owner is told a review is overdue (FS-NOT-05).", "weekly-digest"),
  channelDefault("captureItemsWaiting", "New capture items waiting", "How a person is told capture items are waiting for them (FS-NOT-06).", "daily-teams-summary"),
  channelDefault("ownerChanged", "Relationship owner changed", "How people are told a relationship has a new owner (FS-NOT-07).", "teams"),
  {
    key: "notification.digest.dayAndTime", name: "Weekly digest day and time", description: "When the weekly digest is sent, in Canberra time (FS-DQ-05).",
    kind: "day-and-time", unit: "Canberra time", limits: {}, fsDefault: { day: "monday", time: "07:00" }, change: "here", ownedBy: "F-034",
  },
  ...F032_DEFINITIONS,
  {
    // F-031 CR-F031-07 (FR-021): the channel of a user's weekly digest until they choose their own.
    key: "notification.digest.defaultChannel", name: "Weekly digest default channel",
    description: "How the weekly digest is sent to a user who has not chosen a channel (FR-021).",
    kind: "channel", unit: "", limits: { allowed: ["teams", "email"] }, fsDefault: "teams", change: "here", ownedBy: "F-031", userMayMute: true,
  },
];
