// Overdue, due soon and "due this week" for a commitment (F-021 FR-012, FR-017, FR-031; data-model.md section 4). Pure.
// Every function takes "today" as a Canberra date ("YYYY-MM-DD", from `canberraDateOf`), so the same rule gives the same
// answer for the list, the board, the page, Home and the reminders, and a test can name the day it means.
import { addDaysTo } from "./canberra-date";

export type CommitmentStatusValue = "open" | "in-progress" | "done" | "cancelled";

/** What the rules need of a commitment: its due date and its status. Nothing else decides overdue. */
export interface DueFacts {
  /** "YYYY-MM-DD". */
  dueDate: string;
  status: CommitmentStatusValue;
}

export type DueState = "overdue" | "due-soon" | "none";
export type PinnedGroup = "overdue" | "due-soon";

/** A commitment is "due soon" from today to this many days after it (FR-012). */
export const DUE_SOON_DAYS = 7;

/** Open and In progress are the two statuses of a commitment that still needs doing. */
export function isOpenStatus(status: CommitmentStatusValue): boolean {
  return status === "open" || status === "in-progress";
}

/**
 * Overdue is worked out, never stored (FR-007): an open commitment whose due date is before today. Due today is due soon,
 * not overdue. Done and Cancelled commitments are neither, whatever their date.
 */
export function dueState(commitment: DueFacts, today: string): DueState {
  if (!isOpenStatus(commitment.status)) return "none";
  if (commitment.dueDate < today) return "overdue";
  return commitment.dueDate <= addDaysTo(today, DUE_SOON_DAYS) ? "due-soon" : "none";
}

/** The group the list pins a row in: "Overdue" first, then "Due soon", and no group for the rest (FR-017). */
export function pinnedGroup(state: DueState): PinnedGroup | null {
  return state === "none" ? null : state;
}

/**
 * Home's count (FR-031, P-05): an open commitment due in the Monday-to-Sunday week that holds today. An overdue commitment
 * of this week counts; one from an earlier week does not. The caller limits it to the user's own commitments.
 */
export function dueThisWeek(commitment: DueFacts, today: string): boolean {
  if (!isOpenStatus(commitment.status)) return false;
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 is Sunday
  const monday = addDaysTo(today, -((weekday + 6) % 7));
  const sunday = addDaysTo(monday, 6);
  return commitment.dueDate >= monday && commitment.dueDate <= sunday;
}
