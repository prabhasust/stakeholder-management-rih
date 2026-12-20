// F-025 T069 (FR-011, FR-020, FR-024; contracts/relationship-screens-ui.md UI-02, UI-05): the priority list. Position,
// name with its type, organisation, relationship status, primary owner and latest assessment date, in the order the backend
// gave. The backend never sends a score (Q3) and this part works none out: the position is the only number beside a person.
// A caller without the profile sees M-07 and nothing else; a missing setting M-12; no match M-09; a cut read M-10.
// Owner, 15 Dec 2026: the list is a panel with its name in a band, the position a small round number, the name with its
// type's tile, and quieter cells after it, as on Home and the commitments list.
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDate } from "../../shared/format/date-time";
import { RelationshipMasked, RelationshipSettingsMissing } from "./RelationshipMasked";
import { RelationshipStatusChip } from "./RelationshipStatusPill";
import type { PriorityRow } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";
import { recordPathOf } from "../register/register-paths";
import "./relationships.css";

/** What the list shows: the pages read so far, put together. */
export interface PriorityListView {
  assessmentAccess: boolean;
  settingsReady: boolean;
  rows: readonly PriorityRow[];
  total?: number;
  complete?: boolean;
  /** True when the backend has a next page. */
  hasMore: boolean;
}

export function StakeholderName({ stakeholder }: { stakeholder: PriorityRow["stakeholder"] }) {
  const person = stakeholder.kind === "person";
  return (
    <span className="relationship-name">
      <span className="relationship-name-tile icon-alone" aria-hidden="true"><Icon name={person ? "people" : "organisations"} /></span>
      <span className="relationship-name-words">
        <InAppLink path={recordPathOf(stakeholder.kind, stakeholder.id)}>{stakeholder.name}</InAppLink>
        <span className="relationship-kind">{person ? "Person" : "Organisation"}</span>
      </span>
    </span>
  );
}

export function PriorityList({ view, onShowMore }: { view: PriorityListView; onShowMore?: () => void }) {
  if (!view.assessmentAccess) return <RelationshipMasked />;
  if (!view.settingsReady) return <RelationshipSettingsMissing />;
  return (
    <section aria-labelledby="priority-list-heading" data-testid="priority-list" className="theme-card band-card relationship-list flush-table">
      <h2 id="priority-list-heading" className="relationship-list-head"><span className="icon-chip icon-alone" aria-hidden="true"><Icon name="list" /></span>Priority list ({view.total ?? view.rows.length})</h2>
      {view.complete === false && <p role="status" className="relationship-list-note">{RELATIONSHIP_WORDS.M10}</p>}
      {view.rows.length === 0 ? (
        <p className="relationship-list-note">{RELATIONSHIP_WORDS.M09}</p>
      ) : (
        <table className="list-table relationship-table">
          <caption className="visually-hidden">Stakeholders in priority order</caption>
          <thead>
            <tr>
              <th scope="col">Position</th><th scope="col">Name</th><th scope="col">Organisation</th>
              <th scope="col">Relationship status</th><th scope="col">Primary owner</th><th scope="col">Latest assessment</th>
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row) => (
              <tr key={`${row.stakeholder.kind}-${row.stakeholder.id}`} data-testid="priority-row">
                <td><span className="relationship-position">{row.position}</span></td>
                <th scope="row"><StakeholderName stakeholder={row.stakeholder} /></th>
                <td>{row.organisation === null ? "" : <InAppLink path={recordPathOf("organisation", row.organisation.id)}>{row.organisation.name}</InAppLink>}</td>
                <td><RelationshipStatusChip status={row.relationshipStatus} /></td>
                <td data-none={row.primaryOwner == null ? "true" : undefined}>{row.primaryOwner?.displayName ?? "No owner"}</td>
                <td>{formatDate(row.latestAssessedOn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {view.hasMore && onShowMore !== undefined && <p className="relationship-more compact-buttons"><SecondaryButton label="Show more" onClick={onShowMore} /></p>}
    </section>
  );
}
