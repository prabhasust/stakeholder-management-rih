// F-027: the one access-log entry of a view, drill-through, export or board pack (data-model section 9; FR-014,
// CR-F027-03). It holds ids and filter keys: never a record's words or a name, and the number of restricted records
// left out is written here and nowhere else.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { logReturnedRows } from "../access/access-logging-steps";
import type { AccessRequest } from "../access/access-request";
import type { ReportFilters } from "./filters";
import type { ViewId } from "./report-types";
import type { LiveRecords, RecordKind } from "./row-check";

export type ReportDoor = "dashboard-view" | "dashboard-drill" | "dashboard-export" | "board-pack";

export interface ReportEntry {
  door: ReportDoor;
  view: ViewId;
  /** Set for an export or board pack. */
  format?: string;
  user: UserAccess;
  filters: ReportFilters;
  leftOut: number;
  /** The ids of the records the reply counts, by kind. */
  counted: Record<RecordKind, Set<string>>;
  live: LiveRecords;
  /** Set when nothing was given: the file was too large to send. */
  outcome?: "failed";
}

export function noRecordsCounted(): Record<RecordKind, Set<string>> {
  return { organisation: new Set(), person: new Set(), interaction: new Set(), commitment: new Set(), risk: new Set() };
}

/** The view, what was left out and the filters set, as the entry's detail keys. */
function detailKeys({ view, format, leftOut, filters }: ReportEntry): Array<[string, string]> {
  const optional: Array<[string, string | undefined]> = [
    ["filterRole", filters.role], ["filterTopic", filters.topic], ["filterOrganisation", filters.organisation],
    ["filterOwner", filters.owner === "me" ? "me" : undefined], ["filterFrom", filters.from], ["filterTo", filters.to],
  ];
  const set = optional.filter((pair): pair is [string, string] => pair[1] !== undefined);
  return [["view", view], ...(format === undefined ? [] : [["format", format] as [string, string]]), ["leftOut", String(leftOut)], ...set];
}

/** The counted records of each kind, as the store returned them to this viewer. */
function countedRecords({ counted, live }: ReportEntry): Array<{ table: TableName; rows: StoredRecord[] }> {
  return (Object.keys(counted) as RecordKind[]).map((kind) => ({
    table: kind as TableName,
    rows: [...counted[kind]].sort().flatMap((id) => live[kind].get(id)?.record ?? []),
  }));
}

/** Writes the entry, whatever it counts. A failure means the reply is not given (log_unavailable). */
export function writeReportEntry(request: AccessRequest, entry: ReportEntry): Promise<ConnectorFailureResult | undefined> {
  const [first, ...moreRows] = countedRecords(entry);
  const action = entry.door === "dashboard-export" || entry.door === "board-pack" ? "export" : "read";
  return logReturnedRows(request, {
    operation: action === "export" ? "export" : "list", action, user: entry.user, table: first.table, rows: first.rows,
    moreRows, alwaysLogged: true, reportDetail: { door: entry.door, keys: detailKeys(entry) }, outcome: entry.outcome,
  });
}
