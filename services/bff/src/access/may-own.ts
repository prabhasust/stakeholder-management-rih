// Who may be named the owner of a record (FS-DM-08; F-023 FR-007, F-021 FR-005, CR-F021-08). The owner must be able to
// open the record and, as its owner, change it. Both answers are F-006's decisions on that person's own access, so no
// role is named here. Risks and commitments use this one rule; it moved here from F-023's `risks/risk-owner.ts` with no
// change in behaviour.
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";

/** `facts` are the record's, with the named person as its responsible person. */
export function mayOwnRecord(named: UserAccess, facts: RecordFacts): boolean {
  return decideAction(named, "view", facts).allowed && decideAction(named, "edit", facts).allowed;
}
