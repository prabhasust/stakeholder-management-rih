// F-026 T049 (FR-007, FR-009, FR-013, FR-014, F-021 FR-021; contracts/accountability-screens-ui.md UI-04): the board.
// F-021's shared `Board`, given no `canDrag`, `onDropCard` or `cardControls`: no card can be picked up or moved, because
// this view only shows (FR-007). Each heading states its number in words. A column holding more than its 25 cards offers
// "Show all <n> in the table". Under the default status the Closed column is empty and says why, with a way to include
// closed items.
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Board } from "../../shared/records/Board";
import { Callout } from "../../shared/theme-components/Callout";
import type { AccountabilityBoardReply, AccountabilityRowData } from "./accountability-client";
import { ACCOUNTABILITY_WORDS, totalWords } from "./accountability-messages";
import type { BoardColumnName, StatusFilter } from "./accountability-paths";
import { AccountabilityCard } from "./AccountabilityCard";

export const COLUMN_WORDS: Record<BoardColumnName, string> = { open: "Open", "in-progress": "In progress", overdue: "Overdue", closed: "Closed" };

/** A column heading: its name and its number in words, "Open, 6 items" (FR-014). */
export const columnHeading = (column: BoardColumnName, total: number) => `${COLUMN_WORDS[column]}, ${totalWords(total)}`;

interface BoardViewProps {
  board: AccountabilityBoardReply;
  status: StatusFilter;
  onShowAll: (column: BoardColumnName) => void;
  onIncludeClosed: () => void;
}

export function AccountabilityBoardView({ board, status, onShowAll, onIncludeClosed }: BoardViewProps) {
  const columns = board.columns.map((column) => ({ id: column.column, title: COLUMN_WORDS[column.column], total: column.total, cards: column.rows }));
  return (
    <>
      <Board<AccountabilityRowData>
        columns={columns}
        cardId={(row) => row.id}
        renderCard={(row) => <AccountabilityCard row={row} />}
        onShowAll={(column) => onShowAll(column as BoardColumnName)}
        headingOf={(column) => columnHeading(column.id as BoardColumnName, column.total)}
        emptyOf={(column) => (column.id === "closed" && status === "all-open" ? (
          <div className="board-empty">
            <p>{ACCOUNTABILITY_WORDS.closedNotIncluded}</p>
            <SecondaryButton label={ACCOUNTABILITY_WORDS.includeClosed} onClick={onIncludeClosed} />
          </div>
        ) : undefined)}
      />
      {/* A cancelled commitment is on no column (F-021 FR-021); the list shows it. */}
      <Callout tone="info">{ACCOUNTABILITY_WORDS.cancelledNote}</Callout>
    </>
  );
}
