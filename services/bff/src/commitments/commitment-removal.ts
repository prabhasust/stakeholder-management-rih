// F-021 T043 (FR-011, BRU-10; CR-F021-02 A): removing and restoring a commitment. It follows F-016's interaction removal:
// - A commitment is never deleted. Removing it sets `state` to archived and `removal` to the kind, in one write, so it leaves
//   every list the store already keeps archived rows out of. Its links, associations and history stay.
// - The two kinds are two rights in F-006's matrix (delete with the condition `soft-delete` or `archive`): the S&E Lead's
//   soft delete and the Data Steward's archive. Nothing here names a role: F-006 decides, and this file says which right is asked.
// - A restore is the right of the kind that removed the commitment, whoever holds it now.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { factsOf } from "../access/record-facts";

export const REMOVALS = ["archived", "soft-deleted"] as const;
export type Removal = (typeof REMOVALS)[number];

export const isRemoval = (value: unknown): value is Removal => (REMOVALS as readonly unknown[]).includes(value);

/** The name F-006's matrix gives the right of each kind. */
const RIGHT_OF = { archived: "archive", "soft-deleted": "soft-delete" } as const;

/**
 * F-006's facts for removing this commitment as one kind. The commitment's own `removal` is left out: a commitment that is
 * already removed is answered by the door ("already removed"), after the right of the kind asked for is decided.
 */
export function removalFacts(row: StoredRecord, removal: Removal) {
  return { ...factsOf("commitment", row), removal: undefined, removalKind: RIGHT_OF[removal] };
}

/** The body of a removal (contract RemovalRequest): the kind, and nothing else. A refusal names the property at fault. */
export function removalRequestOf(body: unknown): { removal: Removal } | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  const unknownField = Object.keys(sent).find((name) => name !== "removal");
  if (unknownField !== undefined) return { field: unknownField.slice(0, 60) };
  return isRemoval(sent.removal) ? { removal: sent.removal } : { field: "removal" };
}
