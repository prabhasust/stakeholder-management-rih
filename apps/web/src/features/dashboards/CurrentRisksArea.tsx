// F-027 T042 (FR-003, FR-024): open risks by rating band. The bands and their names are the risk matrix's.
import type { AreaEmptyProps } from "./AreaEmpty";
import { ChartCard } from "./ChartCard";
import { FigureBars } from "./FigureBars";
import type { OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

export function CurrentRisksArea(props: AreaEmptyProps & { figures: readonly Figure[]; onOpen: OpenFigure }) {
  return (
    <ChartCard {...props} title="Current risks" icon="risks" columns={["Band", "Risks"]} noun="risk">
      <FigureBars figures={props.figures} noun="risk" onOpen={props.onOpen} />
    </ChartCard>
  );
}
