// The port of the reports connector, CON-10 (contracts/reports-port.md 1.0.0; FR-013, FR-029, FR-034 to FR-037).
// It is the only way hub code reaches SYS-008 (P4). Five operations, none of which changes anything in the reporting
// service. The port serves a signed-in viewer only: a service identity, or a call with no user, is refused before any
// call is made, and there is no fallback to another identity.
import { createFailureResult, createSuccessResult, type ConnectorFailureResult, type ConnectorResult } from "../shared/result";
import type { ReportRow, ReportTable } from "./mapping";

/** The operations of CON-10, and nothing else (FR-029). */
export const REPORTS_OPERATIONS = ["getReportDetails", "getViewerRows", "getRefreshStatus", "health", "capabilities"] as const;
export type ReportsOperation = (typeof REPORTS_OPERATIONS)[number];

/** The only caller the port serves: the signed-in viewer, with their own delegated token. Never logged. */
export interface ReportsUserCaller {
  kind: "user";
  hubUserId: string;
  token: string;
  requestId: string;
}

export interface ReportDetails {
  reportId: string;
  name: string;
  datasetId: string;
}

export interface ViewerRows {
  table: ReportTable;
  /** Duplicates removed; each row keyed by the hub's column names. */
  rows: ReportRow[];
}

export interface RefreshStatus {
  /** The time of the last refresh, or null when there is none or it is not known. */
  lastRefreshAt: string | null;
  lastRefreshFailed: boolean;
}

export interface ReportsHealth {
  reachable: boolean;
}

export interface ReportsPort {
  getReportDetails(caller: ReportsUserCaller): Promise<ConnectorResult<ReportDetails>>;
  getViewerRows(caller: ReportsUserCaller, table: ReportTable): Promise<ConnectorResult<ViewerRows>>;
  getRefreshStatus(caller: ReportsUserCaller): Promise<ConnectorResult<RefreshStatus>>;
  /** Reachability only: asks for no report and no row (SIM-CON-04). */
  health(): Promise<ConnectorResult<ReportsHealth>>;
  capabilities(): ConnectorResult<readonly string[]>;
}

/** What `capabilities()` gives: the five operations. */
export function reportsCapabilities(): ConnectorResult<readonly string[]> {
  return createSuccessResult({ operation: "capabilities", value: REPORTS_OPERATIONS });
}

/**
 * The refusal for a caller that is not a signed-in user, or undefined when the caller may be served. Every operation
 * that takes a caller asks this first, so a refused call has made no call to the reporting service (FR-013).
 * `caller` is `unknown` on purpose: it may come from code that did not check its types.
 */
export function refusalForCaller(operation: ReportsOperation, caller: unknown): ConnectorFailureResult | undefined {
  if (isSignedInUser(caller)) return undefined;
  return createFailureResult({ operation, category: "forbidden", durationMilliseconds: 0, retryCount: 0, ruleId: "FR-013" });
}

function isSignedInUser(caller: unknown): caller is ReportsUserCaller {
  if (caller === null || typeof caller !== "object") return false;
  const { kind, hubUserId, token, requestId } = caller as Partial<ReportsUserCaller>;
  return kind === "user" && [hubUserId, token, requestId].every((part) => typeof part === "string" && part !== "");
}
