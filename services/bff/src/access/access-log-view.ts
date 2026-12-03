// The two types the access log query and its gap detection share (F-006 T087; FR-018, FR-030; contract schema
// AccessLogEntry). Kept apart so access-log-query.ts and access-log-gaps.ts each import this file, never each other.
import type { AccessLogEntryPage, AccessLogListQuery } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { AccessLogEntryRow } from "../../../../packages/canonical-model/types";
import type { UserRecordStore } from "../records/records-gateway";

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
