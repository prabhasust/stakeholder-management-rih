// F-025 T058 (FR-007, FR-020, FR-022): the one rendering of "this caller may not see assessments" for every screen. "Hidden"
// with its lock icon, then the words of M-07 for a list, map or heat map (M-06 is the page parts' own, in LatestAssessment).
// Nothing derived from an assessment is drawn beside it.
import { RelationshipStatusChip } from "./RelationshipStatusPill";
import { RELATIONSHIP_WORDS } from "./relationship-messages";

export function RelationshipMasked() {
  return (
    <section data-testid="relationship-masked" aria-label="Relationship status">
      <RelationshipStatusChip status={null} />
      <p>{RELATIONSHIP_WORDS.M07}</p>
    </section>
  );
}

/** M-12: a view that needs a setting the hub administrator has not set yet. */
export function RelationshipSettingsMissing() {
  return <p role="status" data-testid="relationship-settings-missing">{RELATIONSHIP_WORDS.M12}</p>;
}
