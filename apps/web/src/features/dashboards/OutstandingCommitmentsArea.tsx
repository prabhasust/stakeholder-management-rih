// F-027 T042 (FR-003, FR-024): outstanding commitments by state: open, in progress, overdue.
import type { AreaEmptyProps } from "./AreaEmpty";
import { ChartCard } from "./ChartCard";
import { FigureBars } from "./FigureBars";
import type { OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

export function OutstandingCommitmentsArea(props: AreaEmptyProps & { figures: readonly Figure[]; onOpen: OpenFigure }) {
  return (
    <ChartCard {...props} title="Outstanding commitments" icon="commitments" columns={["State", "Commitments"]} noun="commitment">
      <FigureBars figures={props.figures} noun="commitment" onOpen={props.onOpen} />
    </ChartCard>
  );
}
