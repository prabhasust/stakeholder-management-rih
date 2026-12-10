// F-024 (FR-019, BRU-010, ADR-F024-01): who may remove a document, by the kind of removal.
// F-006 gives the `delete` action on a document to the S&E Lead and the Data Steward whatever kind is asked (its answer
// key says so, and F-006 is not changed). The business rule is narrower: the S&E Lead soft-deletes and the Data Steward
// archives. This is that narrowing. It is no new grant: F-006 must allow the action first, and a kind that names no
// role, or none at all, is refused (fail closed).
import { decideAction, type RecordFacts } from "../../../../packages/access-model/decide-action";
import type { UserAccess } from "../../../../packages/access-model/user-access";
import type { RoleId } from "../../../../packages/access-model/vocabulary";

export type DocumentRemovalKind = "soft-delete" | "archive";

/** The one role that removes a document in each way. */
const ROLE_OF_KIND: Readonly<Record<DocumentRemovalKind, RoleId>> = { "soft-delete": "se_lead", archive: "data_steward" };

export function mayRemoveDocument(user: UserAccess, kind: DocumentRemovalKind | undefined, document: RecordFacts): boolean {
  if (kind === undefined) return false;
  const holdsTheRole = user.roles.includes(ROLE_OF_KIND[kind]);
  return holdsTheRole && decideAction(user, "delete", { ...document, removalKind: kind }).allowed;
}
