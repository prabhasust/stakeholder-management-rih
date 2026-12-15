// F-025 T076 (FR-013, NFR-UX-05; contracts/relationship-screens-ui.md UI-02): the heat map's table twin. The same organisations
// and the same counts in the same words as the grid; the column heads carry icon and word.
import { Icon } from "../../shared/components/Icon";
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import { countOf, HEAT_COLUMNS, peopleWords, type HeatRow } from "./heat-map-words";

export function HeatMapTable({ rows }: { rows: readonly HeatRow[] }) {
  return (
    <table data-testid="heat-table">
      <caption className="visually-hidden">People counted by organisation and relationship status</caption>
      <thead>
        <tr>
          <th scope="col">Organisation</th>
          {HEAT_COLUMNS.map((column) => (
            <th key={column} scope="col"><Icon name={RELATIONSHIP_STATUS_TONES[column].icon} /> {RELATIONSHIP_STATUS_TONES[column].word}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.organisation.id} data-testid="heat-table-row">
            <th scope="row">{row.organisation.name}</th>
            {HEAT_COLUMNS.map((column) => <td key={column}>{peopleWords(countOf(row, column))}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
