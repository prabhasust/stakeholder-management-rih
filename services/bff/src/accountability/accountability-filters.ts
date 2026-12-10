// F-026 (FR-002, FR-005; data-model.md section 5, DEC-F026-01): which items a request's filters keep.
// T032 adds the status filter; T041 adds owner, stakeholder and role.
import type { AccountabilityItem } from "./accountability-rules";
import type { AccountabilityStatusFilter } from "../api/accountability-query";

/**
 * Whether an item meets the status filter. `all-open` (the default) keeps every open item; `open`, `in-progress` and
 * `overdue` keep the items of that board column; `due-soon` the commitments due soon; `closed` every closed item,
 * Cancelled included; `all` every item.
 */
export function meetsStatus(item: AccountabilityItem, status: AccountabilityStatusFilter): boolean {
  switch (status) {
    case "all-open": return item.open;
    case "open": case "in-progress": case "overdue": return item.boardColumn === status;
    case "due-soon": return item.dueState === "due-soon";
    case "closed": return !item.open;
    case "all": return true;
  }
}
