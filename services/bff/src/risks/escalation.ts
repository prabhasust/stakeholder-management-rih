// F-023 (FR-010, FR-011; CR-F023-02): who may escalate a risk or clear its escalation. The one predicate, used to show
// the buttons and by the escalation doors.
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";

/**
 * The user may change the risk, and is either its owner or holds F-006's escalation approval on it. The rights come
 * from the access model, so no role is named here.
 */
export function mayChangeEscalation(user: UserAccess, facts: RecordFacts): boolean {
  if (!decideAction(user, "edit", facts).allowed) return false;
  return facts.responsiblePerson === user.hubUserId || decideAction(user, "approve", facts).allowed;
}
