// F-025 T054 (FR-017, FR-007): the "Assessment history" section: every assessment, newest first, as a table. Nothing is
// changed or removed from here (FR-004), so there are no row actions. The backend sends at most 200; M-13 says so when it
// cut the list. A caller without the profile sees nothing derived from an assessment.
import { formatDate } from "../../shared/format/date-time";
import { RelationshipStatusChip } from "./RelationshipStatusPill";
import type { StakeholderAssessmentsView } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";

export function AssessmentHistory({ view }: { view: StakeholderAssessmentsView }) {
  if (!view.assessmentAccess) return null;
  return (
    <section aria-labelledby="assessment-history-heading" data-testid="assessment-history">
      <h3 id="assessment-history-heading">Assessment history</h3>
      {view.history.length === 0 ? (
        <p>{RELATIONSHIP_WORDS.M05}</p>
      ) : (
        // Eight columns do not fit a phone: the table scrolls inside this region, so the page itself never scrolls sideways.
        // The region takes focus so a keyboard user can scroll it.
        <div className="assessment-history-scroll" role="region" aria-label="Assessment history table" tabIndex={0}>
        <table>
          <caption className="visually-hidden">Assessments, newest first</caption>
          <thead>
            <tr>
              <th scope="col">Assessed on</th><th scope="col">Relationship status</th><th scope="col">Power</th><th scope="col">Proximity</th>
              <th scope="col">Interest</th><th scope="col">Urgency</th><th scope="col">Assessed by</th><th scope="col">Comment</th>
            </tr>
          </thead>
          <tbody>
            {view.history.map((entry) => (
              <tr key={entry.id} data-testid="assessment-history-row">
                <th scope="row">{formatDate(entry.assessedOn)}</th>
                <td><RelationshipStatusChip status={entry.relationshipStatus} /></td>
                <td>{entry.power}</td><td>{entry.proximity}</td><td>{entry.interest}</td><td>{entry.urgency}</td>
                <td>{entry.assessedBy.displayName}</td>
                <td>{entry.comment ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
      {!view.historyComplete && <p>{RELATIONSHIP_WORDS.M13}</p>}
    </section>
  );
}
