// F-035 T047 (FR-006, FR-012, FR-015; CR-F035-04): draws the actions features registered for a record page's header, after the
// page's own. Draws nothing, not even an empty element, when nothing is registered, so a page looks as it did before.
import { Fragment } from "react";
import { recordHeaderActionsOf } from "./record-header-actions";

export function RegisteredHeaderActions({ table, record }: { table: string; record: { id: string } }) {
  const actions = recordHeaderActionsOf(table);
  if (actions.length === 0) return null;
  return <>{actions.map((action) => <Fragment key={action.id}>{action.render(record)}</Fragment>)}</>;
}
