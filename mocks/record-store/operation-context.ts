// What every operation of the records mock is given, and the few helpers they share (FR-030, FR-029).
import type { IncomingHttpHeaders } from "node:http";
import type { FaultMode } from "../shared/fault-modes";
import type { SeededHubUser } from "../shared/persona";
import { canSeeRow } from "./access-rules";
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
}

/** The text of a header the caller sent once, or nothing. */
export function headerText(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The row version as the real service sends it, a weak entity tag. */
export function etagOf(row: StoredRow): string {
  return `W/"${row.version}"`;
}

/** RS-09: the row, or nothing when it is missing or the caller may not see it (one answer for both). */
export function findVisibleRow(context: OperationContext, entitySet: string, id: string): StoredRow | undefined {
  const row = context.store.find(entitySet, id);
  return row && canSeeRow(context.user, accessOf(row)) ? row : undefined;
}

/** The address of one record, as `OData-EntityId` and `@odata.id` carry it. */
export function recordAddress(context: OperationContext, entitySet: string, id: string): string {
  return `${context.origin}${API_BASE}/${entitySet}(${id})`;
}
