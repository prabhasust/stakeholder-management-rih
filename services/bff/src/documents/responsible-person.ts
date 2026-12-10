// F-024 (FR-018, FS-DM-08): who may be made responsible for a document when it is handed over.
// The named person must be a hub user who may open the document and who, once responsible for it, may update it.
// Both are F-006 decisions on the named person's own access (F-014 `accessOfNamedUser`), never the caller's.
// An Executive or an Approver may open documents but not update them, so neither can hold one.
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";
import { mayOpen } from "../register/owners";

/**
 * Whether `named` may hold a document with these facts.
 * @param named the named person's access, worked out from their groups (`accessOfNamedUser`)
 * @param document the stored document's facts (scope, sensitivity, current responsible person)
 */
export function mayHoldDocument(named: UserAccess, document: RecordFacts): boolean {
  const asResponsible: RecordFacts = { ...document, responsiblePerson: named.hubUserId };
  return mayOpen(named, document) && decideAction(named, "edit", asResponsible).allowed;
}
