// One definition of which tone each status word takes (F-050 FR-013, BI-17). F-014's person statuses and F-013's work-record
// statuses used to live in RegisterBadges.tsx and RecordHeader.tsx; both now read them from here. The values are unchanged.

import type { IconName } from "./icon-name";

/** The tones F-010's tokens hold a colour for: color.status.good, .steady, .cooling, .risk and color.alert.overdue. */
export type StatusTone = "good" | "steady" | "cooling" | "risk" | "overdue";

/** A person's status (F-014): Active is good, Moved is cooling, Left is steady, each with its word. */
export const PERSON_STATUS_TONES: Record<string, { tone: StatusTone; word: string }> = {
  active: { tone: "good", word: "Active" },
  moved: { tone: "cooling", word: "Moved" },
  left: { tone: "steady", word: "Left" },
};

/**
 * A relationship status (F-025, data-model.md section 2.1): the tone, word and icon each takes. Not assessed and Hidden
 * (a caller who may not see assessments) take the neutral card colour, never a status colour. The one place that
 * decides this, so the pill, the list chip, the map and the heat map never disagree.
 */
export type RelationshipTone = StatusTone | "neutral";
export const RELATIONSHIP_STATUS_TONES: Record<"strong" | "steady" | "cooling" | "at-risk" | "not-assessed" | "hidden", { tone: RelationshipTone; word: string; icon: IconName }> = {
  strong: { tone: "good", word: "Strong", icon: "good" },
  steady: { tone: "steady", word: "Steady", icon: "steady" },
  cooling: { tone: "cooling", word: "Cooling", icon: "cooling" },
  "at-risk": { tone: "risk", word: "At risk", icon: "risk" },
  "not-assessed": { tone: "neutral", word: "Not assessed", icon: "question" },
  hidden: { tone: "neutral", word: "Hidden", icon: "lock" },
};

/** Status words of the work records as the pack stores them, to the tone that colours the pill (F-013). */
export const WORK_STATUS_TONES: Record<string, StatusTone> = {
  open: "steady", active: "good", confirmed: "good", draft: "cooling", "in-progress": "steady",
  overdue: "overdue", done: "good", closed: "good",
};

/** The tone of a stored work-record status; any word the table does not know is shown as steady. */
export function workStatusTone(status: string): StatusTone {
  return WORK_STATUS_TONES[status] ?? "steady";
}
