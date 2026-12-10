// F-026 T049 (FR-007, FR-008, FR-013, F-050 FR-032; contracts/accountability-screens-ui.md UI-04): one card of the board.
// The board (F-021's `Board`) draws the card's frame; inside it the type strip (icon and word), the title, a link when the
// item has a page to open, then the owner, the due date or "No due date", the status pill and the sensitivity badge: the
// same parts as a row. The strip is the shared `KindLabel`, not a whole `Card`, so a card has one frame (T056 review).
import { InAppLink } from "../../shared/components/InAppLink";
import { KindLabel } from "../../shared/theme-components/Card";
import type { AccountabilityRowData } from "./accountability-client";
import { itemPathOf } from "./accountability-paths";
import { ItemDue, ItemOwner, ItemSensitivity, ItemStatus } from "./AccountabilityRow";
import "../../shared/theme-components/theme-components.css";

export function AccountabilityCard({ row }: { row: AccountabilityRowData }) {
  const path = itemPathOf(row.type, row.id);
  return (
    <>
      <KindLabel kind={row.type} />
      <p className="list-row-title">{path === undefined ? row.title : <InAppLink path={path}>{row.title}</InAppLink>}</p>
      <ItemOwner row={row} />
      <ItemDue row={row} />
      {/* The board card is a column that stretches each part; held in one line of marks, the pills keep their own width. */}
      <span className="register-marks"><ItemStatus row={row} /><ItemSensitivity row={row} /></span>
    </>
  );
}
