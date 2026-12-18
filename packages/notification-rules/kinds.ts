// The six kinds of notification (F-032 data-model section 1, FR-011). The order here is the contract order: the words,
// the API and the tests all follow it. Email is not built (FR-040), so there is no email kind or channel here.
export const NOTIFICATION_KINDS = [
  "commitment-reminder",
  "position-submitted",
  "position-approved",
  "position-returned",
  "risk-escalated",
  "owner-changed",
] as const;

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

/** Risk escalation cannot be muted (FS 6.17, FR-015). */
export const FIXED_ON_KIND: NotificationKind = "risk-escalated";
