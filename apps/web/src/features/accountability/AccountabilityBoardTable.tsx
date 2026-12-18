// F-026 T050 (FR-009, FR-013, FR-014; contracts/accountability-screens-ui.md UI-04): the board as a table, one page of
// `arrange=column`. "Show all <n> in the table" opens it for one column, headed by that column and its number in words,
// so the n the board showed is the number of rows here. "Show as table" opens it for every column, in board order.
import type { AccountabilityListPage } from "./accountability-client";
import { ACCOUNTABILITY_WORDS } from "./accountability-messages";
import type { BoardColumnName } from "./accountability-paths";
import { columnHeading } from "./AccountabilityBoardView";
import { AccountabilityTable } from "./AccountabilityRow";
import "../../shared/theme-components/theme-components.css";

export function AccountabilityBoardTable({ page, column }: { page: AccountabilityListPage; column?: BoardColumnName }) {
  const heading = column === undefined ? ACCOUNTABILITY_WORDS.showAsTable : columnHeading(column, page.total);
  return (
    <section className="theme-card accountability-board-table" data-testid="board-table" aria-label={heading}>
      {column !== undefined && (
        <div className="section-title-row"><h2 className="section-title">{heading}</h2></div>
      )}
      <AccountabilityTable rows={page.rows} label={heading} />
    </section>
  );
}
