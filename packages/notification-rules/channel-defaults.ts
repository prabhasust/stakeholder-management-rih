// Whether Teams is on for a kind (FR-015, FR-016). Email is not built, so the F-034 default values `teams` and
// `teams-and-email` both mean "Teams on" and every other value, or none, means off. Risk escalation is fixed on.
import { FIXED_ON_KIND, type NotificationKind } from "./kinds";

const TEAMS_VALUES = ["teams", "teams-and-email"];

/**
 * F-034's channel setting of each kind (research R-07), the part after `notification.default.`. One table here, so the send job
 * and the backend's choices door read the same setting for the same kind.
 */
const CHANNEL_SETTING_OF_KIND: Record<NotificationKind, string> = {
  "commitment-reminder": "commitmentDue",
  "position-submitted": "positionSubmitted",
  "position-approved": "positionDecided",
  "position-returned": "positionDecided",
  "risk-escalated": "riskEscalated",
  "owner-changed": "ownerChanged",
};

export const channelSettingKeyOf = (kind: NotificationKind): string => `notification.default.${CHANNEL_SETTING_OF_KIND[kind]}`;

/** Reads one F-034 channel value (`notification.default.<kind>`). */
export function teamsDefaultIsOn(f034Value: string | undefined): boolean {
  return f034Value !== undefined && TEAMS_VALUES.includes(f034Value);
}

/**
 * @param userChoice the user's own row for the kind, or undefined when they have none
 * @param f034Default the administrator default for the kind, or undefined when it could not be read
 */
export function teamsIsOn(kind: NotificationKind, userChoice: boolean | undefined, f034Default: string | undefined): boolean {
  if (kind === FIXED_ON_KIND) return true;
  return userChoice ?? teamsDefaultIsOn(f034Default);
}
