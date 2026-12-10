// Removing and restoring an interaction (F-016 FR-014, FR-035; ADR-F016-05; contracts/interaction-bff.openapi.yaml
// removeInteraction, restoreInteraction, listRemovedInteractions).
// - An interaction is never deleted. Removing it sets `state` to archived and `removal` to the kind, in one write: the
//   interaction then leaves every list the store already keeps archived rows out of.
// - The two kinds are two different rights in F-006's matrix (delete with the condition `soft-delete` or `archive`). The
//   kind is the record of the acting role, so nothing here names a role: F-006 decides, and this file only says which
//   right is asked for.
// - A restore is the right of the kind that removed the interaction, whoever holds it now.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import type { InteractionTypeRef } from "./interaction-types";
import { typeRefOf } from "./interaction-types";

export const REMOVALS = ["archived", "soft-deleted"] as const;
export type Removal = (typeof REMOVALS)[number];

export const isRemoval = (value: unknown): value is Removal => (REMOVALS as readonly unknown[]).includes(value);

/** The name F-006's matrix gives the right of each kind. */
const RIGHT_OF = { archived: "archive", "soft-deleted": "soft-delete" } as const;

/** The columns the removal doors read: what F-006's decision needs, and what the removed list shows. */
export const REMOVAL_FIELDS = ["subject", "interactionType", "occurredAt", "status", "state", "removal", "responsiblePerson", "modifiedOn"];

/**
 * F-006's facts for removing this interaction as one kind. The interaction's own `removal` is left out: an interaction that
 * is already removed is answered by the door ("already removed"), after the right of the kind asked for is decided.
 */
export function removalFacts(row: StoredRecord, removal: Removal) {
  return { ...factsOf("interaction", row), removal: undefined, removalKind: RIGHT_OF[removal] };
}

/**
 * Whether the user holds the right of one kind anywhere: F-006's decision on a confirmed interaction at the lowest level in
 * each scope the user holds. A user with no scope holds nothing. Which interactions that right reaches is the list's own
 * read, which F-006 limits to the scope and level the user holds.
 */
export function holdsRemovalRight(user: UserAccess, removal: Removal): boolean {
  return user.scopes.some((scope) => decideAction(user, "delete", {
    ...factsOf("interaction", { scope, sensitivity: "general", status: "confirmed", responsiblePerson: user.hubUserId }),
    removalKind: RIGHT_OF[removal],
  }).allowed);
}

/** One line of the restore list (contract RemovedInteraction). `removedOn` is when the row last changed: the removal. */
export function removedInteractionOf(row: StoredRecord, types: ReadonlyMap<string, InteractionTypeRef>) {
  return {
    id: row.id,
    subject: typeof row.subject === "string" ? row.subject : "",
    occurredAt: String(row.occurredAt),
    type: typeRefOf(types, typeof row.interactionType === "string" ? row.interactionType : ""),
    removal: row.removal as Removal,
    removedOn: String(row.modifiedOn),
  };
}
