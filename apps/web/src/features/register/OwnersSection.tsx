// A stakeholder's owners (F-014 FR-012, FR-014, FR-015; UI-02, UI-05): the primary owner, or "No primary owner" in
// words, the secondary owners, and "Earlier owners" with when each started and ended. An internal person has no
// owners: its page shows "Responsible person" instead (FR-014), which the person page draws.
import { formatDate } from "../../shared/format/date-time";
import type { OwnerAssignment, OwnersSection as Owners } from "./register-client";
import { REGISTER_WORDS } from "./register-messages";

const periodWords = (assignment: OwnerAssignment) =>
  `from ${formatDate(assignment.start)}${assignment.end === null ? "" : ` to ${formatDate(assignment.end)}`}`;

export function OwnersSection({ owners }: { owners: Owners }) {
  return (
    <section data-testid="owners">
      <h3>Owners</h3>
      <p data-testid="primary-owner">
        Primary owner: {owners.primary === null ? REGISTER_WORDS.noPrimaryOwner : owners.primary.user.displayName}
      </p>
      {owners.secondary.length > 0 && (
        <>
          <h4>Secondary owners</h4>
          <ul data-testid="secondary-owners">
            {owners.secondary.map((assignment) => <li key={assignment.assignmentId}>{assignment.user.displayName}</li>)}
          </ul>
        </>
      )}
      {owners.ended.length > 0 && (
        <>
          <h4>Earlier owners</h4>
          <ul data-testid="earlier-owners">
            {owners.ended.map((assignment) => (
              <li key={assignment.assignmentId}>{assignment.user.displayName}, {periodWords(assignment)}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
