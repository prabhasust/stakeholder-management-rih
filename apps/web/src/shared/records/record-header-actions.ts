// F-035 T047 (FR-006, FR-012, FR-015; CR-F035-04 A): the actions a feature adds to the header of a record page, per table.
// The register and commitments pages draw `recordHeaderActionsOf(table)` after their own actions, so they never import the
// feature that registered them (the dependency runs one way). An action shows only while its feature has registered it.
import type { ReactNode } from "react";

export interface RecordHeaderAction {
  /** Unique within a table: registering an id again replaces the action and keeps its place. */
  id: string;
  render: (record: { id: string }) => ReactNode;
}

const actionsByTable = new Map<string, RecordHeaderAction[]>();

/** Adds an action to a table's record header. Returns the way to remove it again. */
export function registerRecordHeaderAction(table: string, action: RecordHeaderAction): () => void {
  const kept = actionsByTable.get(table) ?? [];
  const place = kept.findIndex((one) => one.id === action.id);
  if (place === -1) kept.push(action);
  else kept[place] = action;
  actionsByTable.set(table, kept);
  return () => {
    actionsByTable.set(table, (actionsByTable.get(table) ?? []).filter((one) => one !== action));
  };
}

/** The registered actions of a table's record header, in the order they were registered (none when no feature adds any). */
export function recordHeaderActionsOf(table: string): readonly RecordHeaderAction[] {
  return [...(actionsByTable.get(table) ?? [])];
}
