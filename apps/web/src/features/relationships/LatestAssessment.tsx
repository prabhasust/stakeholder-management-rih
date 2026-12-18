// F-025 T054 (FR-017, FR-007, FR-020; contracts/relationship-screens-ui.md): the "Latest assessment" section of a person or
// organisation page. A caller without the column profile sees "Hidden" and M-06, never a value. A stakeholder with no
// assessment sees M-05. Every value is the backend's; nothing here works out a status or a score.
import { formatDate } from "../../shared/format/date-time";
import { RelationshipStatusChip } from "./RelationshipStatusPill";
import type { AssessmentEntry, StakeholderAssessmentsView } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";

const SENTIMENT_WORDS: Record<string, string> = { positive: "Positive", neutral: "Neutral", negative: "Negative" };

/** One assessment's fields as a term list; also the first line of each history row's detail. */
export function AssessmentFacts({ entry }: { entry: AssessmentEntry }) {
  return (
    <dl className="assessment-facts" data-testid="assessment-facts">
      <dt>Relationship status</dt><dd><RelationshipStatusChip status={entry.relationshipStatus} /></dd>
      <dt>Sentiment</dt><dd>{entry.sentiment === null ? "Not recorded" : SENTIMENT_WORDS[entry.sentiment]}</dd>
      <dt>Power</dt><dd>{entry.power}</dd>
      <dt>Proximity</dt><dd>{entry.proximity}</dd>
      <dt>Interest</dt><dd>{entry.interest}</dd>
      <dt>Urgency</dt><dd>{entry.urgency}</dd>
      <dt>Comment</dt><dd>{entry.comment ?? "None"}</dd>
      <dt>Assessed by</dt><dd>{entry.assessedBy.displayName}</dd>
      <dt>Assessed on</dt><dd>{formatDate(entry.assessedOn)}</dd>
    </dl>
  );
}

export function LatestAssessment({ view }: { view: StakeholderAssessmentsView }) {
  return (
    <section aria-labelledby="latest-assessment-heading" data-testid="latest-assessment">
      <h3 id="latest-assessment-heading">Latest assessment</h3>
      {!view.assessmentAccess ? (
        <>
          <RelationshipStatusChip status={null} />
          <p>{RELATIONSHIP_WORDS.M06}</p>
        </>
      ) : view.latest === null ? (
        <p>{RELATIONSHIP_WORDS.M05}</p>
      ) : (
        <AssessmentFacts entry={view.latest} />
      )}
    </section>
  );
}
