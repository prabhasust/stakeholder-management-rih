// The words a Teams message may hold: the kind of notification and nothing else (FR-011, Q3). A message never carries
// a title, name, date or record link, so this one table is the whole of what Teams is told.
import type { NotificationKind } from "./kinds";

export const KIND_WORDS: Record<NotificationKind, string> = {
  "commitment-reminder": "Commitment reminder",
  "position-submitted": "Position waiting for approval",
  "position-approved": "Position approved",
  "position-returned": "Position returned",
  "risk-escalated": "Risk escalation",
  "owner-changed": "Relationship owner changed",
};

export function kindWordsOf(kind: NotificationKind): string {
  return KIND_WORDS[kind];
}
