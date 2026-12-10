// F-025 T054 (FR-017, FR-020, NFR-002; contracts/relationship-screens-ui.md): how the relationship status has moved. The
// line is F-013's TrendChart, one point for each assessment, higher for a stronger status; the list beside it says each
// point's date and status in words, so the meaning never depends on the line or its colour. One point shows that point and M-08.
import { formatDate } from "../../shared/format/date-time";
import { TrendChart } from "../../shared/records/TrendChart";
import { RelationshipStatusChip } from "./RelationshipStatusPill";
import type { AssessedStatus, StakeholderAssessmentsView } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";

/** How high each status sits on the line: stronger is higher. Only the shape of the line uses this; the words carry the meaning. */
const HEIGHT_OF: Record<AssessedStatus, number> = { "at-risk": 1, cooling: 2, steady: 3, strong: 4 };

export function RelationshipTrend({ view }: { view: StakeholderAssessmentsView }) {
  if (!view.assessmentAccess || view.trend.length === 0) return null;
  const points = view.trend.map((point) => ({ period: formatDate(point.assessedOn), count: HEIGHT_OF[point.relationshipStatus] }));
  return (
    <section aria-labelledby="relationship-trend-heading" data-testid="relationship-trend">
      <h3 id="relationship-trend-heading">Relationship status over time</h3>
      {view.trend.length > 1 && <TrendChart label="Relationship status over time, oldest first" points={points} />}
      <ol data-testid="relationship-trend-points">
        {view.trend.map((point) => (
          <li key={`${point.assessedOn}-${point.relationshipStatus}`}>
            {formatDate(point.assessedOn)} <RelationshipStatusChip status={point.relationshipStatus} />
          </li>
        ))}
      </ol>
      {view.trend.length < 2 && <p>{RELATIONSHIP_WORDS.M08}</p>}
    </section>
  );
}
