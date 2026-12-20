// F-027 T042 (FR-007): a number in a table that opens the rows behind it. A nought has no rows, so it is only a number.
import { selectName, type Noun, type OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

export function FigureButton({ figure, noun, onOpen }: { figure: Figure; noun: Noun; onOpen: OpenFigure }) {
  if (figure.count === 0) return <>0</>;
  return (
    <button type="button" className="dashboard-figure" aria-label={selectName(figure, noun)} onClick={() => onOpen(figure)}>
      {figure.count}
    </button>
  );
}
