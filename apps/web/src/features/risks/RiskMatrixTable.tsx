// The matrix as a table (F-023 FR-020, NFR-002): the same 25 cells in words, for a screen reader, for printing and
// for a narrow screen.
import "../../shared/records/records.css";
import { countWords, type GridCell } from "./RiskMatrixGrid";

export function RiskMatrixTable({ cells, onChoose }: { cells: readonly GridCell[]; onChoose: (likelihood: number, consequence: number) => void }) {
  return (
    <div className="list-table-wrap">
      <table className="list-table" aria-label="Risk matrix as a table">
        <thead>
          <tr>{["Likelihood", "Consequence", "Risks", "Band"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
        </thead>
        <tbody>
          {cells.map((cell) => (
            <tr key={`${cell.likelihood}-${cell.consequence}`}>
              <td>{cell.likelihood}</td>
              <td>{cell.consequence}</td>
              <td>
                <button type="button" className="risk-link-button" onClick={() => onChoose(cell.likelihood, cell.consequence)}>
                  {countWords(cell.count)}
                </button>
              </td>
              <td>{cell.bandWord}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
