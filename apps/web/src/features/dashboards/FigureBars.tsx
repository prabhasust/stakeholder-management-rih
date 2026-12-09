// F-027 T042 (FR-007, FR-024): one labelled bar for each figure of an area, with its count; a bar with something in it
// opens its rows.
import { StatusBar } from "../../shared/theme-components/StatusBar";
import { selectName, totalOf, type Noun, type OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

// The colour of each bar, by the end of its figure id. A band the settings add has no known colour, so it is neutral.
const TONES: Record<string, "good" | "warning" | "risk"> = {
  "band:low": "good", "band:medium": "warning", "band:high": "risk",
  "state:in-progress": "good", "state:overdue": "risk",
};

export function FigureBars({ figures, noun, onOpen }: { figures: readonly Figure[]; noun: Noun; onOpen: OpenFigure }) {
  const total = totalOf(figures);
  return (
    <>
      {figures.map((figure) => (
        <StatusBar key={figure.figureId} label={figure.label} count={figure.count} total={total}
          tone={TONES[figure.figureId.split("/")[1]] ?? "neutral"}
          onSelect={figure.count > 0 ? () => onOpen(figure) : undefined} selectName={selectName(figure, noun)} />
      ))}
    </>
  );
}
