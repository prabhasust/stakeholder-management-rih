// The port of the reporting tool connector, CON-26 (contracts/wider-backend-ports.md section 4, version 1.0.0; FR-009, FR-010).
// It is the only way hub code reaches SYS-026 (P4). It pushes a dataset's rows and reads a report's status. It holds NO audience or
// access rule (CF-04): the hub limits the rows to the report's audience and the requester before the push (FR-009), and this
// connector carries the rows it is given.
import type { ConnectorMode } from "../shared/types";
import type { ConnectorReadiness } from "../shared/readiness";
import type { ConnectorResult } from "../shared/result";
import type { CallContext, CallLimits, ExportRowRules, ExportableRecord, RefusedRow } from "../shared/wider-backend";

export type { CallContext, CallLimits, ExportRowRules, ExportableRecord, RefusedRow } from "../shared/wider-backend";

/** The operations of CON-26, and nothing else (US7-7). */
export const REPORTING_OPERATIONS = ["pushRows", "readReportStatus", "health", "capabilities"] as const;
export type ReportingOperation = (typeof REPORTING_OPERATIONS)[number];

/** The id and table of a row about to be sent: what the access log entry of an export names (never a value). */
export interface RowToSend {
  sourceTable: string;
  rowId: string;
}

export interface PushInput {
  /** `^DS-[A-Z0-9-]{1,40}$`. */
  datasetId: string;
  /** `^PUSH-[A-Za-z0-9-]{1,60}$`, chosen by the hub. Sending the same id again leaves the dataset the same. */
  pushId: string;
  records: ExportableRecord[];
  rules: ExportRowRules;
  /** Called once, after the row rules and before the request, even for an empty push. `false` stops it: `log_unavailable`, nothing sent. */
  beforeSend(rows: RowToSend[]): Promise<boolean>;
}

export interface PushSent {
  datasetId: string;
  pushId: string;
  sentRowCount: number;
  refusedRows: RefusedRow[];
}

export interface ReportStatus {
  reportId: string;
  status: "no_data" | "ready" | "refreshing" | "failed";
  link: string;
}

export interface ReportingHealth {
  status: "ok" | "unavailable" | "blocked";
  mode: ConnectorMode;
}

export interface ReportingPort {
  pushRows(context: CallContext, request: PushInput, limits?: CallLimits): Promise<ConnectorResult<PushSent>>;
  readReportStatus(context: CallContext, reportId: string, limits?: CallLimits): Promise<ConnectorResult<ReportStatus>>;
  /** Makes no request: the target has no health operation. Answers from readiness and, later, the breaker. */
  health(context: CallContext): Promise<ConnectorResult<ReportingHealth>>;
  capabilities(): ConnectorResult<readonly string[]>;
  /** Read by F-047 (DEC-F042-21). Worked out from the catalogue record each time it is asked. */
  readiness(): ConnectorReadiness;
}
