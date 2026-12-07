// One definition of which tone each status word takes (F-050 FR-013, BI-17). F-014's person statuses and F-013's work-record
// statuses used to live in RegisterBadges.tsx and RecordHeader.tsx; both now read them from here. The values are unchanged.

/** The tones F-010's tokens hold a colour for: color.status.good, .steady, .cooling, .risk and color.alert.overdue. */
export type StatusTone = "good" | "steady" | "cooling" | "risk" | "overdue";

/** A person's status (F-014): Active is good, Moved is cooling, Left is steady, each with its word. */
export const PERSON_STATUS_TONES: Record<string, { tone: StatusTone; word: string }> = {
  active: { tone: "good", word: "Active" },
  moved: { tone: "cooling", word: "Moved" },
  left: { tone: "steady", word: "Left" },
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
