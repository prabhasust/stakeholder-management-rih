// F-027 T042 (FR-003, FR-009): a view's headline counts and its areas in two columns (design-system.md 10). The "needs
// attention" place stays empty, so nothing is drawn for it.
import { KpiStrip } from "../../shared/theme-components/KpiStrip";
import type { AreaEmptyProps } from "./AreaEmpty";
import { CurrentRisksArea } from "./CurrentRisksArea";
import { EngagementActivityArea } from "./EngagementActivityArea";
import { EscalatedRisksArea } from "./EscalatedRisksArea";
import { totalOf, type OpenFigure } from "./figures";
import { KeyRelationshipsArea } from "./KeyRelationshipsArea";
import { OutstandingCommitmentsArea } from "./OutstandingCommitmentsArea";
import type { AreaId, DashboardView, Figure } from "./reports-client";

/** Each total is of its area; the organisations are counted once each, however many figures name them. */
function headlinesOf(figures: (area: AreaId) => readonly Figure[]) {
  const organisations = new Set(figures("key-relationships").map((figure) => figure.figureId.split(":")[1]));
  return [
    { label: "Organisations engaged", number: organisations.size },
    { label: "Open risks", number: totalOf(figures("current-risks")) },
    { label: "Confirmed interactions", number: totalOf(figures("engagement-activity")) },
    { label: "Outstanding commitments", number: totalOf(figures("outstanding-commitments")) },
  ];
}

export function DashboardAreas({ value, onOpen, ...empty }: AreaEmptyProps & { value: DashboardView; onOpen: OpenFigure }) {
  const figures = (area: AreaId) => value.areas.find((candidate) => candidate.area === area)?.figures ?? [];
  const escalated = value.areas.find((area) => area.area === "escalated-risks");
  const area = (id: AreaId) => ({ ...empty, figures: figures(id), onOpen });
  return (
    <>
      <div className="theme-card theme-card-summary">
        <KpiStrip figures={headlinesOf(figures)} />
      </div>
      <div className="dashboard-columns">
        <div className="dashboard-column">
          <KeyRelationshipsArea {...area("key-relationships")} />
          <EngagementActivityArea {...area("engagement-activity")} />
        </div>
        <div className="dashboard-column">
          <CurrentRisksArea {...area("current-risks")} />
          <OutstandingCommitmentsArea {...area("outstanding-commitments")} />
          {escalated && <EscalatedRisksArea {...empty} risks={escalated.escalated ?? []} />}
        </div>
      </div>
    </>
  );
}
