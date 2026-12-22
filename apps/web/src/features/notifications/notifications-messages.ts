// The words of the notification screens (F-032 contracts/notification-screens-ui.md). In one file so a reviewer reads them together.
import { KIND_WORDS } from "../../../../../packages/notification-rules/words";
import type { NotificationKind } from "./notifications-client";

export const NOTIFICATION_WORDS = {
  button: "Notifications",
  panelTitle: "Notifications",
  empty: "No notifications",
  loadFailed: "The notifications could not be loaded. Try again.",
  unreadWord: "Unread",
  markAll: "Mark all as read",
  showMore: "Show more",
  captureWaiting: (count: number) => `${count} capture ${count === 1 ? "item" : "items"} waiting`,
  openCaptureInbox: "Open capture inbox",
  /** The hidden words after the count, so the button's name reads "Notifications 3 unread" or "Notifications no unread". */
  unreadSuffix: "unread",
  noneUnreadSuffix: "no unread",
  recordKind: { commitment: "Commitment", position: "Position", risk: "Risk", person: "Stakeholder", organisation: "Stakeholder" },
  /** The date line of a commitment reminder. */
  due: (date: string) => `Due ${date}`,
} as const;

export const PROFILE_NOTIFICATION_WORDS = {
  cardTitle: "Notifications",
  teamsLabel: (kindWords: string) => `${kindWords}: Teams`,
  own: "Your choice",
  default: "Default",
  fixed: "Fixed",
  riskFixed: "Risk escalations always go to Teams and cannot be turned off.",
  save: "Save",
  saving: "Saving…",
  saved: "Saved",
  loadFailed: "Your notification choices could not be loaded. Try again.",
  saveFailed: "Your choices were not saved. Try again.",
} as const;

/** The kind of notification in words, for the profile rows: the same table the Teams message uses (FR-011). */
export const KIND_LABELS: Record<NotificationKind, string> = KIND_WORDS;
