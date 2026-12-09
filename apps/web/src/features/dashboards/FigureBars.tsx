// F-027 T042 (FR-007, FR-024): one labelled bar for each figure of an area, with its count; a bar with something in it
// opens its rows.
import { StatusBar } from "../../shared/theme-components/StatusBar";
import { selectName, totalOf, type Noun, type OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

export function FigureBars({ figures, noun, onOpen }: { figures: readonly Figure[]; noun: Noun; onOpen: OpenFigure }) {
  const total = totalOf(figures);
  return (
    <>
      {figures.map((figure) => (
        <StatusBar key={figure.figureId} label={figure.label} count={figure.count} total={total}
          onSelect={figure.count > 0 ? () => onOpen(figure) : undefined} selectName={selectName(figure, noun)} />
      ))}
    </>
  );
}
