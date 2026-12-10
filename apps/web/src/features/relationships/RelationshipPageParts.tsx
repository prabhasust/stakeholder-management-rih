// F-025 T054, T055 (FR-017, FR-018, FR-007, FR-024; CR-F025-03 part B): what the relationship feature puts on F-014's person and
// organisation pages, through the record-page slots. `RelationshipHeaderMark` is the status pill on the roles line (a person) or
// in the header (an organisation); `RelationshipSummarySections` are the Summary tab's sections after the linked records: the
// latest assessment, the trend, the history and the "Record an assessment" action. Both take one read (assessments-store).
import { useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { AssessmentForm } from "./AssessmentForm";
import { AssessmentHistory } from "./AssessmentHistory";
import { LatestAssessment } from "./LatestAssessment";
import { RelationshipStatusPill } from "./RelationshipStatusPill";
import { RelationshipTrend } from "./RelationshipTrend";
import { useStakeholderAssessments } from "./use-stakeholder-assessments";
import type { StakeholderKind } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";
import "./relationships.css";

/** The pill: "Owner-assessed: Cooling" once assessed; "Not assessed", or "Hidden" with a lock, plain. Nothing while loading or when the read failed. */
export function RelationshipHeaderMark({ kind, id }: { kind: StakeholderKind; id: string }) {
  const { read } = useStakeholderAssessments(kind, id);
  if (read.status !== "ready") return null;
  const { relationshipStatus } = read.view;
  const assessed = relationshipStatus !== null && relationshipStatus !== "not-assessed";
  return <RelationshipStatusPill status={relationshipStatus} owner={assessed} />;
}

export function RelationshipSummarySections({ kind, id }: { kind: StakeholderKind; id: string }) {
  const { read, reload } = useStakeholderAssessments(kind, id);
  const [recording, setRecording] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  if (read.status === "loading") return <LoadingState />;
  if (read.status === "failed") {
    const message = problemMessage(read.kind, "read");
    return <ErrorState message={message.lines.join(" ")} onTryAgain={message.action === "try_again" ? reload : undefined} />;
  }
  const { view } = read;
  return (
    <div data-testid="relationship-sections">
      {justSaved && <p role="status">{RELATIONSHIP_WORDS.saved}</p>}
      <LatestAssessment view={view} />
      {view.canRecord && !recording && <SecondaryButton label="Record an assessment" onClick={() => { setJustSaved(false); setRecording(true); }} />}
      <RelationshipTrend view={view} />
      <AssessmentHistory view={view} />
      {recording && (
        <AssessmentForm
          kind={kind} id={id} name={view.stakeholder.name}
          onClose={() => setRecording(false)}
          onSaved={() => { setRecording(false); setJustSaved(true); reload(); }}
        />
      )}
    </div>
  );
}
