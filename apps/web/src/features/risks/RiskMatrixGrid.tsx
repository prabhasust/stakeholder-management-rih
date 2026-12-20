// The 5 x 5 risk matrix (F-023 FR-020, FR-030, NFR-UX-05): likelihood across, consequence up. Each cell is a button
// that says its count and band in words, so colour is never the only signal. The arrow keys move between cells.
// The grid is given each cell's tone: band-colours.ts stays the one place that decides how a band looks.
import { useRef, type KeyboardEvent } from "react";
import type { HomeRiskCell } from "../../shared/records/home-card-registry";
import "./risks.css";

/** A cell of the register's matrix is the same shape as one on Home's card, so it is declared once. */
export type GridCell = HomeRiskCell;

const SCALE = [1, 2, 3, 4, 5];
const TOP_DOWN = [...SCALE].reverse();

export const countWords = (count: number) => (count === 0 ? "No risks" : count === 1 ? "1 risk" : `${count} risks`);

/** How far each arrow key moves: right and left along likelihood, up and down along consequence. */
const MOVES: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

export function RiskMatrixGrid({ cells, onChoose }: { cells: readonly GridCell[]; onChoose: (likelihood: number, consequence: number) => void }) {
  const buttons = useRef(new Map<string, HTMLButtonElement | null>());

  function move(event: KeyboardEvent, cell: GridCell) {
    const step = MOVES[event.key];
    if (step === undefined) return;
    event.preventDefault();
    // At an edge there is no such cell, and focus stays where it is.
    buttons.current.get(`${cell.likelihood + step[0]}-${cell.consequence + step[1]}`)?.focus();
  }

  return (
    <div className="risk-matrix" role="group" aria-label="Risk matrix: likelihood across, consequence up">
      {TOP_DOWN.map((consequence) => (
        <div key={consequence} className="risk-matrix-row">
          <span className="risk-matrix-axis" aria-hidden="true">Consequence {consequence}</span>
          {SCALE.map((likelihood) => {
            const cell = cells.find((each) => each.likelihood === likelihood && each.consequence === consequence);
            if (cell === undefined) return <span key={likelihood} />;
            const words = countWords(cell.count);
            return (
              <button
                key={likelihood} type="button" className={`risk-matrix-cell risk-tone-${cell.tone}`} data-tone={cell.tone}
                data-empty={cell.count === 0 ? "true" : undefined}
                aria-label={`Likelihood ${likelihood}, consequence ${consequence}: ${words}, ${cell.bandWord}`}
                ref={(element) => { buttons.current.set(`${likelihood}-${consequence}`, element); }}
                onClick={() => onChoose(likelihood, consequence)}
                onKeyDown={(event) => move(event, cell)}
              >
                {/* The space keeps the visible words apart, so they match the button's name (WCAG 2.5.3). */}
                <span className="risk-matrix-count">{words}</span>{" "}
                <span>{cell.bandWord}</span>
              </button>
            );
          })}
        </div>
      ))}
      <div className="risk-matrix-row" aria-hidden="true">
        <span />
        {SCALE.map((likelihood) => <span key={likelihood} className="risk-matrix-axis">Likelihood {likelihood}</span>)}
      </div>
    </div>
  );
}
