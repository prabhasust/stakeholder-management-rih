// F-025 T076 (FR-013, FR-020, FR-024, NFR-UX-03, NFR-UX-04, NFR-UX-05; contracts/relationship-screens-ui.md UI-02, UI-04;
// design-system.md 12.6): the heat map's count grid. One row for each organisation, five status columns. Every cell, an empty one
// too, is a button that says its count in words and its column; arrow keys move between cells. A cell with people takes its
// column's status tone from the shared status-pill classes; an empty cell and every "Not assessed" cell are the plain card colour.
import { useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "../../shared/components/Icon";
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import { countOf, HEAT_COLUMNS, peopleWords, type HeatRow } from "./heat-map-words";
import type { RelationshipStatus } from "./relationship-client";
import "../../shared/components/primitives.css";
import "./relationships.css";

export interface HeatCellChoice { row: HeatRow; column: RelationshipStatus; count: number }

/** The class that colours a cell, or none for the plain card colour (UI-04). */
function toneClass(column: RelationshipStatus, count: number): string {
  const { tone } = RELATIONSHIP_STATUS_TONES[column];
  return count === 0 || tone === "neutral" ? "" : `status-pill-${tone}`;
}

export function HeatMapGrid({ rows, onChoose }: { rows: readonly HeatRow[]; onChoose: (choice: HeatCellChoice) => void }) {
  const cells = useRef(new Map<string, HTMLButtonElement>());
  const [active, setActive] = useState({ row: 0, column: 0 });

  function move(event: KeyboardEvent, row: number, column: number) {
    const delta: Record<string, [number, number]> = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };
    const step = delta[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = {
      row: Math.min(rows.length - 1, Math.max(0, row + step[0])),
      column: Math.min(HEAT_COLUMNS.length - 1, Math.max(0, column + step[1])),
    };
    setActive(next);
    cells.current.get(`${next.row}-${next.column}`)?.focus();
  }

  return (
    <div className="heat-grid" role="group" aria-label="Heat map: organisations by relationship status" data-testid="heat-grid">
      <div className="heat-grid-row" aria-hidden="true">
        <span />
        {HEAT_COLUMNS.map((column) => (
          <span key={column} className="heat-grid-head"><Icon name={RELATIONSHIP_STATUS_TONES[column].icon} />{RELATIONSHIP_STATUS_TONES[column].word}</span>
        ))}
      </div>
      {rows.map((row, rowIndex) => (
        <div key={row.organisation.id} className="heat-grid-row">
          <span className="heat-grid-organisation">{row.organisation.name}</span>
          {HEAT_COLUMNS.map((column, columnIndex) => {
            const count = countOf(row, column);
            const key = `${rowIndex}-${columnIndex}`;
            return (
              <button
                key={column} type="button" data-testid="heat-cell" data-column={column}
                className={`heat-cell ${toneClass(column, count)}`}
                ref={(element) => { if (element === null) cells.current.delete(key); else cells.current.set(key, element); }}
                tabIndex={active.row === rowIndex && active.column === columnIndex ? 0 : -1}
                aria-label={`${row.organisation.name}, ${RELATIONSHIP_STATUS_TONES[column].word}: ${peopleWords(count)}`}
                onFocus={() => setActive({ row: rowIndex, column: columnIndex })}
                onKeyDown={(event) => move(event, rowIndex, columnIndex)}
                onClick={() => onChoose({ row, column, count })}
              >
                <span className="heat-cell-count">{peopleWords(count)}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
