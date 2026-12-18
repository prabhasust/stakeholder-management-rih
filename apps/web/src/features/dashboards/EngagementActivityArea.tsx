// F-027 T042 (FR-003, FR-024): confirmed interactions for each month of the period.
import { TrendChart } from "../../shared/records/TrendChart";
import type { AreaEmptyProps } from "./AreaEmpty";
import { ChartCard } from "./ChartCard";
import { selectName, type OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

/** "Mar 26" from the month at the end of a figure id, "engagement-activity/month:2026-03". */
function shortMonthOf({ figureId, label }: Figure): string {
  return `${label.slice(0, 3)} ${figureId.slice(-5, -3)}`;
}

export function EngagementActivityArea(props: AreaEmptyProps & { figures: readonly Figure[]; onOpen: OpenFigure }) {
  const { figures, onOpen } = props;
  const points = figures.map((figure) => ({
    period: figure.label, count: figure.count, shortPeriod: shortMonthOf(figure), selectName: selectName(figure, "interaction"),
  }));
  return (
    <ChartCard {...props} title="Engagement activity" icon="interactions" columns={["Month", "Interactions"]} noun="interaction">
      <TrendChart label="Confirmed interactions by month" points={points} onSelect={(index) => onOpen(figures[index])} />
    </ChartCard>
  );
}
