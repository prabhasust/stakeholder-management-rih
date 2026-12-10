// Reads of the five capture tables, always the caller's own rows (FR-041). Every query made here asks `user eq me`,
// so the hub never reads wider and filters afterwards. F-006's reads then add the role step, the hub's second check
// (owner, scope and level), the hiding of the note text and the access log.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { TableName } from "../../../../packages/canonical-model/types";
import { listRecords } from "../access/access-reads";
import { failure, type AccessRequest } from "../access/access-request";

/** What a caller may narrow or page a read by. */
export type OwnRowsQuery = Pick<ListQuery, "where" | "orderBy" | "fields" | "pageSize" | "cursor" | "includeArchived">;

type OwnRows = Promise<ConnectorResult<{ records: StoredRecord[]; nextCursor?: string }>>;
type OwnRow = Promise<ConnectorResult<StoredRecord | undefined>>;

function ownRows(request: AccessRequest, table: TableName, query: OwnRowsQuery = {}): OwnRows {
  // `user` is written last, so no caller of this module can ask for another user's rows.
  return listRecords(request, table, { ...query, where: { ...query.where, user: request.caller.objectId } });
}

/** The first row of the caller's own rows, or nothing. */
async function firstOwnRow(request: AccessRequest, table: TableName, query: OwnRowsQuery): OwnRow {
  const rows = await ownRows(request, table, { ...query, pageSize: 1 });
  return rows.status === "failure" ? rows : { ...rows, value: rows.value.records[0] };
}

export function ownItems(request: AccessRequest, query?: OwnRowsQuery): OwnRows {
  return ownRows(request, "capture-item", query);
}

/** One capture item by id. Another user's item and a made-up id get the same `not_found`. */
export async function ownItem(request: AccessRequest, id: string, fields?: string[]): Promise<ConnectorResult<StoredRecord>> {
  const found = await firstOwnRow(request, "capture-item", { where: { id }, fields });
  if (found.status === "failure") return found;
  return found.value ? { ...found, value: found.value } : failure("read", "not_found");
}

/** The caller's current calendar matching decision: the newest row that is not archived (data-model §3). */
export function ownOptInDecision(request: AccessRequest): OwnRow {
  return firstOwnRow(request, "calendar-opt-in", { orderBy: { field: "decidedAt", direction: "desc" } });
}

/** The caller's read point that is not archived; with `optInId`, only one that belongs to that opt-in. */
export function ownReadPoint(request: AccessRequest, optInId?: string): OwnRow {
  return firstOwnRow(request, "calendar-read-point", optInId === undefined ? {} : { where: { optIn: optInId } });
}

export function ownRateRecords(request: AccessRequest, query?: OwnRowsQuery): OwnRows {
  return ownRows(request, "capture-rate", query);
}

export function ownWaitingAttachments(request: AccessRequest, query?: OwnRowsQuery): OwnRows {
  return ownRows(request, "waiting-attachment", query);
}
