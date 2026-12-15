// F-027: the reads of one request from the reporting service (data-model section 4.2). Every read is made as the viewer,
// and nothing is kept once the request is answered (FR-015, D12).
import type { ReportsUserCaller } from "../../../../connectors/reports/port";
import { REPORT_TABLES } from "../../../../connectors/reports/mapping";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import type { VerifiedClaims } from "../auth/token-verifier";
import {
  emptyTables, failedWith, succeeded, UNAVAILABLE, type ReportProblem, type ReportsServices, type ReportTables, type Result,
} from "./report-types";

/** The longest all the reads of one view may take together. */
export const VIEW_BUDGET_MILLISECONDS = 9_000;

export interface ReportData {
  tables: ReportTables;
  refresh: { lastRefreshAt: string | null; lastRefreshFailed: boolean };
}

/**
 * What a failed read tells the caller (data-model section 4.1). The service refusing the viewer, or knowing no such
 * report, is "unavailable": the hub never turns it into its own 401 or 403 (DEC-F027-23).
 */
export function problemOfReportFailure(failure: ConnectorFailureResult): ReportProblem {
  const { category, retryAfterMilliseconds } = failure.error;
  if (category === "throttled") return { kind: "throttled", retryAfterSeconds: Math.max(1, Math.ceil((retryAfterMilliseconds ?? 1_000) / 1_000)) };
  if (category === "timeout") return { kind: "timeout" };
  if (category === "bad_data") return { kind: "bad_data" };
  return UNAVAILABLE;
}

/** The reads' result, or `timeout` when they take longer than the budget. */
async function withinBudget<T>(reads: Promise<T>, budgetMilliseconds: number): Promise<T | "timeout"> {
  let timer: NodeJS.Timeout | undefined;
  const expired = new Promise<"timeout">((resolve) => { timer = setTimeout(() => resolve("timeout"), budgetMilliseconds); });
  try {
    return await Promise.race([reads, expired]);
  } finally {
    clearTimeout(timer);
  }
}

/** The eight tables and the refresh status, read in parallel as the viewer. Any failure fails the whole read. */
export async function readReportData(
  services: ReportsServices, claims: VerifiedClaims, requestId: string, budgetMilliseconds: number = VIEW_BUDGET_MILLISECONDS,
): Promise<Result<ReportData>> {
  const token = services.viewerToken(claims);
  if (token === undefined) return failedWith(UNAVAILABLE);
  const caller: ReportsUserCaller = { kind: "user", hubUserId: claims.oid, token, requestId };
  const reads = Promise.all([
    Promise.all(REPORT_TABLES.map((table) => services.port.getViewerRows(caller, table))),
    services.port.getRefreshStatus(caller),
  ]);

  const answered = await withinBudget(reads, budgetMilliseconds);
  if (answered === "timeout") return failedWith({ kind: "timeout" });
  const [rowReads, refreshRead] = answered;
  const failed = [...rowReads, refreshRead].find((read: ConnectorResult<unknown>) => read.status === "failure");
  if (failed && failed.status === "failure") return failedWith(problemOfReportFailure(failed));

  const tables = emptyTables();
  for (const read of rowReads) if (read.status === "success") tables[read.value.table] = [...read.value.rows];
  if (refreshRead.status !== "success") return failedWith(UNAVAILABLE);
  return succeeded({ tables, refresh: refreshRead.value });
}
