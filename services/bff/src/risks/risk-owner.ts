// F-023 T036 (FR-007, FS-DM-08): who may be named the owner of a risk. The owner must be able to open the risk and,
// as its owner, change it. Both answers are F-006's decisions on that person's own access, so no role is named here.
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";

/** `facts` are the risk's, with the named person as its responsible person. */
export function mayOwnRisk(named: UserAccess, facts: RecordFacts): boolean {
  return decideAction(named, "view", facts).allowed && decideAction(named, "edit", facts).allowed;
}
