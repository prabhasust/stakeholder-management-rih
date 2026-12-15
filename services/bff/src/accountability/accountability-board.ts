// F-026 T047 (FR-007, FR-009; data-model.md sections 5 and 6): the board. Four columns in order Open, In progress, Overdue,
// Closed, each with at most 25 cards in board order and the total of the items it holds. Every total is over the items
// returned to this user. A cancelled commitment is on no column.
import { inColumnOrder } from "./accountability-order";
import { ACCOUNTABILITY_COLUMNS, type AccountabilityColumn, type AccountabilityItem } from "./accountability-rules";

/** The most cards a column shows; the rest are reached through the board table (FR-009). */
export const BOARD_CARD_LIMIT = 25;

export interface BoardColumn {
  column: AccountabilityColumn;
  items: AccountabilityItem[];
  total: number;
}

export function boardColumnsOf(items: readonly AccountabilityItem[]): BoardColumn[] {
  return ACCOUNTABILITY_COLUMNS.map((column) => {
    const inColumn = inColumnOrder(items, column);
    return { column, items: inColumn.slice(0, BOARD_CARD_LIMIT), total: inColumn.length };
  });
}
