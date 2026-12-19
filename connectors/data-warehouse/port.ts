// The port of the warehouse connector, CON-24 (contracts/wider-backend-ports.md section 2, version 1.0.0; FR-001, FR-004).
// It is the only way hub code reaches SYS-016 (P4). It loads rows and reads a load's status. It has NO operation that reads
// rows back (FR-004, US1-9): the warehouse is the client's, and the hub keeps no copy.
import type { ConnectorMode } from "../shared/types";
import type { ConnectorReadiness } from "../shared/readiness";
import type { ConnectorResult } from "../shared/result";
import type { CallContext, CallLimits, ExportRowRules, ExportableRecord, RefusedRow } from "../shared/wider-backend";

export type { CallContext, CallLimits, ExportRowRules, ExportableRecord, RefusedRow } from "../shared/wider-backend";

/** The operations of CON-24, and nothing else (US7-7). */
export const WAREHOUSE_OPERATIONS = ["load", "readLoadStatus", "health", "capabilities"] as const;
export type WarehouseOperation = (typeof WAREHOUSE_OPERATIONS)[number];

/** The id and table of a row about to be sent: what the access log entry of an export names (never a value). */
export interface RowToSend {
  sourceTable: string;
  sourceRecordId: string;
}

export interface LoadInput {
  /** `^LOAD-[A-Za-z0-9-]{1,60}$`, chosen by the hub. Sending the same id again replaces that load's rows. */
  loadId: string;
  /** ISO 8601 with a zone. */
  loadTime: string;
  records: ExportableRecord[];
  rules: ExportRowRules;
  /** Called once, after the row rules and before the first request. `false` stops the load: `log_unavailable`, nothing sent. */
  beforeSend(rows: RowToSend[]): Promise<boolean>;
}

export interface LoadSent {
  loadId: string;
  sentRowCount: number;
  /** The hub's `loadChecksum` of the rows it sent; the gateway compares it with the target's (DS-14). */
  sentChecksum: string;
  refusedRows: RefusedRow[];
}

export interface LoadStatus {
  loadId: string;
  status: "complete" | "failed";
  rowCount: number;
  checksum: string;
}

export interface WarehouseHealth {
  status: "ok" | "unavailable" | "blocked";
  mode: ConnectorMode;
}

export interface WarehousePort {
  load(context: CallContext, request: LoadInput, limits?: CallLimits): Promise<ConnectorResult<LoadSent>>;
  readLoadStatus(context: CallContext, loadId: string, limits?: CallLimits): Promise<ConnectorResult<LoadStatus>>;
  /** Makes no request: the target has no health operation. Answers from readiness and, later, the breaker. */
  health(context: CallContext): Promise<ConnectorResult<WarehouseHealth>>;
  capabilities(): ConnectorResult<readonly string[]>;
  /** Read by F-047 (DEC-F042-21). Worked out from the catalogue record each time it is asked. */
  readiness(): ConnectorReadiness;
}
