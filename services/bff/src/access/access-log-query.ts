// AccessLog.query (F-006 T087; FR-018, FR-030; contracts/access-model-port.md section 3, access-bff.openapi.yaml
// listAccessLogEntries; data-model section 8; research R-05). The compliance reviewer's "who saw what": the entries
// for one record or one period, in time order, read through CON-08 as the signed-in reviewer (the service identity
// reads nothing, DEC-F006-20). For a period, every settings change in the `srih_setting` change history with no
// matching entry is listed as an entry with outcome `gap`, so a change whose entry was never written (a repair while the
// log was down, before its late write) is always flagged. Joining Microsoft 365 audit events is F-008 (CON-12).
import type { AccessLogEntryPage, AccessLogListQuery } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { AccessLogEntryRow } from "../../../../packages/canonical-model/types";
import type { UserRecordStore } from "../records/records-gateway";
import { readSettingsGaps } from "./access-log-gaps";

/** "Who saw what" for one record (`<table>:<uuid>`) or for one period (`from` inclusive, `to` exclusive). */
export type AccessLogQuery = { record: string } | { from: string; to: string };

/** One entry as the reviewer receives it (contract schema AccessLogEntry): no writer, ids and field names as lists. */
export type AccessLogEntryView = Omit<AccessLogEntryRow, "writer" | "actingUser" | "recordIds" | "fieldNames"> & {
  id: string;
  time: string;
  user: string;
  recordIds?: string[];
  fieldNames?: string[];
};

/** What the reviewer's own access to the store gives the query: the log list and the setting rows' history. */
export interface AccessLogReviewer {
  listEntries(query: AccessLogListQuery): Promise<ConnectorResult<AccessLogEntryPage>>;
  settingsStore: Pick<UserRecordStore, "listRecords" | "readChangeHistory">;
}

export type AccessLogQueryResult =
  | { kind: "page"; entries: AccessLogEntryView[]; nextCursor?: string }
  | { kind: "bad_cursor" }
  | { kind: "unavailable" };

/**
 * Where the next page starts. `storeCursor` is the store's cursor of the store page being read; `skip` is how many of
 * that page's entries were already given (a page full of gaps can stop part way through a store page); `gaps` is how
 * many gaps were already given; `storeDone` says the store has no more entries, only gaps remain.
 */
interface QueryPosition {
  storeCursor?: string;
  skip: number;
  gaps: number;
  storeDone?: boolean;
}

const START: QueryPosition = { skip: 0, gaps: 0 };
/** The contract's limit for a cursor. */
const MAX_CURSOR_CHARACTERS = 200;

/** One page of the answer. Gaps are worked out again on every page, from the store, so nothing is cached. */
export async function queryAccessLog(
  reviewer: AccessLogReviewer, query: AccessLogQuery, page: { cursor?: string; pageSize: number },
): Promise<AccessLogQueryResult> {
  const position = page.cursor === undefined ? START : positionOf(page.cursor);
  if (position === undefined) return { kind: "bad_cursor" };
  const gaps = "record" in query ? [] : await readSettingsGaps(reviewer, query.from, query.to);
  if (gaps === undefined) return { kind: "unavailable" };

  let stored: AccessLogEntryView[] = [];
  let nextStoreCursor: string | undefined;
  if (!position.storeDone) {
    const listed = await reviewer.listEntries({ ...storeQueryOf(query), pageSize: page.pageSize, cursor: position.storeCursor });
    if (listed.status === "failure") return { kind: "unavailable" };
    stored = listed.value.entries.slice(position.skip).map(viewOfEntry);
    nextStoreCursor = listed.value.nextCursor;
  }
  // A gap later than the last entry of this store page waits: the next store page may hold earlier entries.
  const lastStoredTime = stored.length > 0 ? stored[stored.length - 1].time : undefined;
  const waiting = gaps.slice(position.gaps)
    .filter((gap) => nextStoreCursor === undefined || (lastStoredTime !== undefined && Date.parse(gap.time) <= Date.parse(lastStoredTime)));
  const given = mergeByTime(stored, waiting).slice(0, page.pageSize);
  const next = nextPositionOf(position, given, { stored: stored.length, nextStoreCursor, totalGaps: gaps.length });
  return { kind: "page", entries: given, ...(next === undefined ? {} : { nextCursor: cursorOf(next) }) };
}

/** Where the following page starts, or undefined when this was the last page. */
function nextPositionOf(
  position: QueryPosition, given: readonly AccessLogEntryView[], seen: { stored: number; nextStoreCursor?: string; totalGaps: number },
): QueryPosition | undefined {
  const givenGaps = given.filter((entry) => entry.outcome === "gap").length;
  const givenStored = given.length - givenGaps;
  const gapsGiven = position.gaps + givenGaps;
  if (givenStored < seen.stored) return { storeCursor: position.storeCursor, skip: position.skip + givenStored, gaps: gapsGiven, storeDone: position.storeDone };
  if (seen.nextStoreCursor !== undefined) return { storeCursor: seen.nextStoreCursor, skip: 0, gaps: gapsGiven };
  if (gapsGiven < seen.totalGaps) return { skip: 0, gaps: gapsGiven, storeDone: true };
  return undefined;
}

/** The store's filter for the query: the record's table and id, or the period. */
export function storeQueryOf(query: AccessLogQuery): AccessLogListQuery {
  if ("from" in query) return { from: query.from, to: query.to };
  const [recordTable, recordId] = query.record.split(":");
  return { recordTable, recordId };
}

/** Entries and gaps in time order; on the same time a stored entry comes first. */
function mergeByTime(stored: readonly AccessLogEntryView[], gaps: readonly AccessLogEntryView[]): AccessLogEntryView[] {
  const merged: AccessLogEntryView[] = [];
  let gapIndex = 0;
  for (const entry of stored) {
    while (gapIndex < gaps.length && Date.parse(gaps[gapIndex].time) < Date.parse(entry.time)) merged.push(gaps[gapIndex++]);
    merged.push(entry);
  }
  return [...merged, ...gaps.slice(gapIndex)];
}

/** A stored entry as the reviewer receives it. The writer (the service identity) is not shown (contract). */
export function viewOfEntry(row: AccessLogEntryRow): AccessLogEntryView {
  const { writer: _writer, actingUser, recordIds, fieldNames, ...rest } = row;
  return {
    ...rest,
    id: String(row.id),
    time: String(row.time),
    user: actingUser ?? "unknown",
    ...(recordIds ? { recordIds: recordIds.split("\n") } : {}),
    ...(fieldNames ? { fieldNames: fieldNames.split(",") } : {}),
  };
}

/** The cursor is the position as base64url JSON: opaque to the caller, and checked when it comes back. */
function cursorOf(position: QueryPosition): string {
  return Buffer.from(JSON.stringify(position)).toString("base64url");
}

function positionOf(cursor: string): QueryPosition | undefined {
  if (cursor.length > MAX_CURSOR_CHARACTERS) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    return undefined;
  }
  return isPosition(parsed) ? parsed : undefined;
}

function isPosition(value: unknown): value is QueryPosition {
  if (typeof value !== "object" || value === null) return false;
  const { storeCursor, skip, gaps, storeDone } = value as Record<string, unknown>;
  const isCount = (count: unknown) => Number.isInteger(count) && (count as number) >= 0;
  return isCount(skip) && isCount(gaps) && (storeCursor === undefined || typeof storeCursor === "string")
    && (storeDone === undefined || typeof storeDone === "boolean");
}
