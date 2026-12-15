// F-025 T070 (FR-012, FR-020, NFR-UX-05; contracts/relationship-screens-ui.md UI-02): the table twin of the priority map. It
// holds the same stakeholders as the points do, with the four facts the map draws (power, interest, urgency and status), and
// sorts by name, power, interest, urgency or relationship status. Power, interest and urgency are the numbers the map's axes
// and sizes use (UI-03); nothing else is worked out here.
import { useState } from "react";
import { RelationshipStatusChip } from "./RelationshipStatusPill";
import { StakeholderName } from "./PriorityList";
import type { AssessedStatus, MapPoint, StakeholderRef } from "./relationship-client";

export interface MapTableRow {
  stakeholder: StakeholderRef;
  power: number;
  interest: number;
  urgency: number;
  relationshipStatus: AssessedStatus;
  /** Priority position: the order the list uses. */
  position: number;
}

/** Every stakeholder of every point, one row each, in priority order. */
export function tableRowsOf(points: readonly MapPoint[]): MapTableRow[] {
  return points
    .flatMap((point) => point.members.map((member) => ({
      stakeholder: member.stakeholder, power: point.power, interest: point.interest,
      urgency: member.urgency, relationshipStatus: member.relationshipStatus, position: member.position,
    })))
    .sort((first, second) => first.position - second.position);
}

type SortKey = "name" | "power" | "interest" | "urgency" | "status";
const COLUMNS: ReadonlyArray<{ key: SortKey; label: string }> = [
  { key: "name", label: "Name" }, { key: "power", label: "Power" }, { key: "interest", label: "Interest" },
  { key: "urgency", label: "Urgency" }, { key: "status", label: "Relationship status" },
];
/** Strongest first, so "ascending" reads from Strong to At risk. */
const STATUS_ORDER: Record<AssessedStatus, number> = { strong: 0, steady: 1, cooling: 2, "at-risk": 3 };

function compare(key: SortKey, first: MapTableRow, second: MapTableRow): number {
  switch (key) {
    case "name": return first.stakeholder.name.localeCompare(second.stakeholder.name);
    case "status": return STATUS_ORDER[first.relationshipStatus] - STATUS_ORDER[second.relationshipStatus];
    default: return first[key] - second[key];
  }
}

/** The rows sorted by one column; ties keep the priority order. */
export function sortedRows(rows: readonly MapTableRow[], key: SortKey | undefined, descending: boolean): MapTableRow[] {
  if (key === undefined) return [...rows];
  return [...rows].sort((first, second) => (descending ? -1 : 1) * compare(key, first, second) || first.position - second.position);
}

export function PriorityMapTable({ points }: { points: readonly MapPoint[] }) {
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean } | undefined>(undefined);
  const rows = sortedRows(tableRowsOf(points), sort?.key, sort?.descending ?? false);

  function sortBy(key: SortKey) {
    setSort(sort?.key === key ? { key, descending: !sort.descending } : { key, descending: false });
  }

  return (
    <table data-testid="priority-map-table" className="list-table relationship-table">
      <caption className="visually-hidden">Stakeholders on the priority map</caption>
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th key={column.key} scope="col" aria-sort={sort?.key !== column.key ? "none" : sort.descending ? "descending" : "ascending"}>
              <button type="button" onClick={() => sortBy(column.key)}>{column.label}</button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.stakeholder.kind}-${row.stakeholder.id}`} data-testid="priority-map-table-row">
            <th scope="row"><StakeholderName stakeholder={row.stakeholder} /></th>
            <td>{row.power}</td><td>{row.interest}</td><td>{row.urgency}</td>
            <td><RelationshipStatusChip status={row.relationshipStatus} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
