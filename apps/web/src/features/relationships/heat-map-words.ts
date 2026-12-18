// F-025 T076 (FR-013, FR-020, NFR-UX-03; contracts/relationship-screens-ui.md UI-02): the heat map's columns and how a count
// is said. The grid and its table twin both read these, so they never disagree.
import type { HeatMapView, RelationshipStatus } from "./relationship-client";

/** The five columns, in the order the backend gives its cells (contract HeatRow). */
export const HEAT_COLUMNS: readonly RelationshipStatus[] = ["strong", "steady", "cooling", "at-risk", "not-assessed"];

/** "No people", "1 person", "3 people". */
export function peopleWords(count: number): string {
  if (count === 0) return "No people";
  return count === 1 ? "1 person" : `${count} people`;
}

export type HeatRow = HeatMapView["rows"][number];

/** The count of one cell; a column the row has no cell for is none. */
export function countOf(row: HeatRow, column: RelationshipStatus): number {
  return row.cells.find((cell) => cell.column === column)?.count ?? 0;
}
