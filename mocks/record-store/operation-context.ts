// What every operation of the records mock is given, and the few helpers they share (FR-030, FR-029).
import type { IncomingHttpHeaders } from "node:http";
import type { FaultMode } from "../shared/fault-modes";
import type { SeededHubUser } from "../shared/persona";
import { canSeeRow } from "./access-rules";
import { isAnotherUsersRow } from "./capture-owner-rule";
import { isNotAPartyTo } from "./party-only-rule";
import { isPastRetention } from "./notification-retention";
import type { Sensitivity } from "./columns";
import { isAnotherUsersDraft } from "./draft-rule";
import { isHiddenByAudience } from "./position-audience";
import type { Reply } from "./reply";
import { accessOf, type RecordStore, type StoredRow } from "./store";

export const API_BASE = "/api/data/v9.2";

export interface OperationContext {
  store: RecordStore;
  /** The seeded user whose token made the call; RS-09 and RS-10 are judged for this user. */
  user: SeededHubUser;
  /** The hub user row id of that user, written into the change history. */
  userId: string;
  /** Scheme, address and port the caller used, so links in a reply stay on the mock. */
  origin: string;
  pathname: string;
  /** The query string exactly as received, so a next link keeps the caller's own parameters. */
  rawQuery: string;
  query: URLSearchParams;
  headers: IncomingHttpHeaders;
  faultMode: FaultMode;
  /** Inside a change set: the rules that can only be judged once every write of it is in. */
  atCommit?: Array<() => Reply | undefined>;
}

/** The text of a header the caller sent once, or nothing. */
export function headerText(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The row version as the real service sends it, a weak entity tag. */
export function etagOf(row: StoredRow): string {
  return `W/"${row.version}"`;
}

/**
 * RS-09, and RS-16 for a Document held mid-move (F-006 data-model section 13 rule 3): while the move is held, the
 * Document is seen only by a user who can see both where it is and where its record now is, so a move never widens
 * who sees it.
 */
export function canSeeStoredRow(context: Pick<OperationContext, "store" | "user">, row: StoredRow): boolean {
  // RS-21 (F-018), before scope and level: a capture row is its owner's alone.
  if (isAnotherUsersRow(context.user, row)) return false;
  // RS-37 (F-035): a follow, mention or noted mark is seen only by the users it names.
  if (isNotAPartyTo(context.user, row)) return false;
  // F-032 RS-45: a notification older than the retention setting is not listed or read, and stays in the store.
  if (isPastRetention(context.store, row)) return false;
  if (!canSeeRow(context.user, accessOf(row))) return false;
  // RS-20 (F-016): another user's draft interaction, and a link to it, are not seen at all.
  if (isAnotherUsersDraft(context.store, context.user, row)) return false;
  // RS-38 (F-022): an open position version, and a never-approved position, are seen by their audience alone.
  if (isHiddenByAudience(context.store, context.user, row)) return false;
  const heldMove = context.store.heldMoveOf(row.id);
  if (!heldMove) return true;
  // A held move keeps the scope and level keys themselves (`retail-facing`, `sensitive`), not option numbers.
  const target = { scope: String(heldMove.columns.srih_toscope), sensitivity: heldMove.columns.srih_tosensitivity as Sensitivity, entitySet: row.entitySet };
  return canSeeRow(context.user, target);
}

/** RS-09 and RS-16: the row, or nothing when it is missing or the caller may not see it (one answer for both). */
export function findVisibleRow(context: OperationContext, entitySet: string, id: string): StoredRow | undefined {
  const row = context.store.find(entitySet, id);
  return row && canSeeStoredRow(context, row) ? row : undefined;
}

/** The address of one record, as `OData-EntityId` and `@odata.id` carry it. */
export function recordAddress(context: OperationContext, entitySet: string, id: string): string {
  return `${context.origin}${API_BASE}/${entitySet}(${id})`;
}
