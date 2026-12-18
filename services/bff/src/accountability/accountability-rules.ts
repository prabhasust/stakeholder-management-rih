// F-026 T013 (FR-002, FR-003, FR-007; ADR-F026-02; data-model.md sections 2 to 4): one accountability item from a stored
// issue, commitment or risk. Open, due state and board column are worked out here on the day given, never stored.
// - A commitment uses F-021's rules (packages/commitment-rules), so the view and the commitments list agree. F-021's
//   column "done" is shown as "closed" (Q2); a Cancelled commitment is on no column.
// - A risk is open unless its status is "closed" (F-023 stores only open or closed).
// - An issue uses `issueIsOpen` (issue-state.ts), which F-022 will replace.
// Issues and risks have no due date here, so they are never overdue or due soon (Q4).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { boardColumn, dueState, isOpenStatus, type DueState } from "../../../../packages/commitment-rules";
import type { Sensitivity } from "../../../../packages/access-model";
import { dueFactsOf } from "../commitments/commitment-page";
import { issueIsOpen } from "./issue-state";

export type AccountabilityItemType = "issue" | "commitment" | "risk";
export type AccountabilityColumn = "open" | "in-progress" | "overdue" | "closed";

/** The board's columns in the order it shows them (data-model.md section 4). */
export const ACCOUNTABILITY_COLUMNS: readonly AccountabilityColumn[] = ["open", "in-progress", "overdue", "closed"];

/** An issue, commitment or risk as the view shows it. The owner is an id here; the door names it. */
export interface AccountabilityItem {
  id: string;
  type: AccountabilityItemType;
  title: string;
  /** The responsible person's hub user id, or null when the record names none (the "No owner" group). */
  ownerId: string | null;
  /** "YYYY-MM-DD" for a commitment; null for an issue or a risk. */
  dueDate: string | null;
  /** The stored status word, shown as it is. */
  status: string;
  open: boolean;
  dueState: DueState;
  /** Null only for a Cancelled commitment. */
  boardColumn: AccountabilityColumn | null;
  sensitivity: Sensitivity;
}

/** The item a stored row is, on the Canberra day `today` ("YYYY-MM-DD"). */
export function accountabilityItemOf(type: AccountabilityItemType, row: StoredRecord, today: string): AccountabilityItem {
  const shared = {
    id: row.id,
    type,
    title: String(row.title ?? ""),
    ownerId: typeof row.responsiblePerson === "string" && row.responsiblePerson !== "" ? row.responsiblePerson : null,
    status: String(row.status ?? ""),
    sensitivity: row.sensitivity as Sensitivity,
  };
  if (type === "commitment") {
    const facts = dueFactsOf(row);
    const column = boardColumn(facts, today);
    // A commitment brought over from the old system may have no due date (FS-MIG-01, F-034 FR-033); the contract then
    // says null, as for an issue or a risk, rather than the word "undefined".
    const dueDate = typeof row.dueDate === "string" && row.dueDate !== "" ? facts.dueDate : null;
    return {
      ...shared, dueDate, open: isOpenStatus(facts.status), dueState: dueState(facts, today),
      boardColumn: column === "done" ? "closed" : column,
    };
  }
  const open = type === "issue" ? issueIsOpen(shared.status) : shared.status !== "closed";
  return { ...shared, dueDate: null, open, dueState: "none", boardColumn: open ? "open" : "closed" };
}
