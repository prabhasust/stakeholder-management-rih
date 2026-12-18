// The board column of a commitment (F-021 FR-019; data-model.md section 4). Pure.
// Four columns: Overdue, Open, In progress and Done. An overdue commitment is in Overdue whatever its open status, so
// moving it to In progress does not take it out. A Cancelled commitment is on no column (decided at G2, Q5).
import { dueState, type DueFacts } from "./due-state";

export type BoardColumn = "overdue" | "open" | "in-progress" | "done";

/** The columns in the order the board shows them. */
export const BOARD_COLUMNS: readonly BoardColumn[] = ["overdue", "open", "in-progress", "done"];

/** The column a commitment is in today, or null when it is on none. */
export function boardColumn(commitment: DueFacts, today: string): BoardColumn | null {
  if (commitment.status === "cancelled") return null;
  if (commitment.status === "done") return "done";
  if (dueState(commitment, today) === "overdue") return "overdue";
  return commitment.status;
}
