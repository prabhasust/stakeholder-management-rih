// F-026 T049 (FR-007, FR-008, FR-013, F-050 FR-032; contracts/accountability-screens-ui.md UI-04): one card of the board.
// The shared `Card` draws the type strip (icon and word); under it the title, a link when the item has a page to open,
// then the owner, the due date or "No due date", and the status pill: the same parts as a row of the list.
import { InAppLink } from "../../shared/components/InAppLink";
import { Card } from "../../shared/theme-components/Card";
import type { AccountabilityRowData } from "./accountability-client";
import { itemPathOf } from "./accountability-paths";
import { ItemDue, ItemOwner, ItemStatus } from "./AccountabilityRow";
import "../../shared/theme-components/theme-components.css";

export function AccountabilityCard({ row }: { row: AccountabilityRowData }) {
  const path = itemPathOf(row.type, row.id);
  return (
    <Card kind={row.type}>
      <p className="list-row-title">{path === undefined ? row.title : <InAppLink path={path}>{row.title}</InAppLink>}</p>
      <ItemOwner row={row} />
      <ItemDue row={row} />
      <ItemStatus row={row} />
    </Card>
  );
}
