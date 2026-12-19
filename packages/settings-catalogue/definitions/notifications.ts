// F-034 data-model section 4 (FR-011): the channel each kind of notification uses for a user with no choice of their own, and
// the weekly digest's day and time. A user's own choice, including a mute, is F-032's and is never touched here.
import type { SettingDefinition } from "../kinds";

const CHANNELS = ["teams", "email", "teams-and-email", "weekly-digest", "daily-teams-summary", "none"];

function channelDefault(key: string, name: string, description: string, fsDefault: string, mayMute = true): SettingDefinition {
  return {
    key: `notification.default.${key}`, name, description, kind: "channel", unit: "", fsDefault, change: "here", ownedBy: "F-034", userMayMute: mayMute,
    // FS 6.17: a risk escalation is never switched off, so "none" is refused for it and no user may mute it.
    limits: { allowed: CHANNELS, ...(mayMute ? {} : { refused: ["none"] }) },
  };
}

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
  {
    // F-031 CR-F031-07 (FR-021): the channel of a user's weekly digest until they choose their own.
    key: "notification.digest.defaultChannel", name: "Weekly digest default channel",
    description: "How the weekly digest is sent to a user who has not chosen a channel (FR-021).",
    kind: "channel", unit: "", limits: { allowed: ["teams", "email"] }, fsDefault: "teams", change: "here", ownedBy: "F-031", userMayMute: true,
  },
];
