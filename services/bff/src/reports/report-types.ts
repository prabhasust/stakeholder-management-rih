// F-027: the shapes the report modules share (data-model sections 1 and 4).
import type { ReportsPort } from "../../../../connectors/reports/port";
import { REPORT_TABLES, type ReportRow, type ReportTable } from "../../../../connectors/reports/mapping";
import type { ConnectorMode } from "../../../../connectors/shared/types";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import type { VerifiedClaims } from "../auth/token-verifier";

/** What the dashboard routes need to reach the reporting service. */
export interface ReportsServices {
  /** CON-10, the only way to the reporting service. */
  port: ReportsPort;
  /** The signed-in viewer's own token for the reporting service; undefined when there is none, and the view fails. */
  viewerToken(claims: VerifiedClaims): string | undefined;
  /** True in simulated mode: the page is then labelled "Simulated data" (FR-048). */
  simulated: boolean;
  /** The connector's own mode. Every file made outside `live` says its data is simulated (FR-018, SIM-DAT-09). */
  connectorMode: ConnectorMode;
}

export type ViewId = "executive" | "board" | "engager";

/** The rows of each of the eight tables. */
export type ReportTables = Record<ReportTable, ReportRow[]>;

export function emptyTables(): ReportTables {
  return Object.fromEntries(REPORT_TABLES.map((table) => [table, [] as ReportRow[]])) as ReportTables;
}

/** Why a request gets no view, as the BFF's problem replies say it. */
export type ReportProblem = Extract<RegisterDoorOutcome, { kind: "problem" }>["problem"];

export type Result<T> = { ok: true; value: T } | { ok: false; problem: ReportProblem };

export const succeeded = <T>(value: T): Result<T> => ({ ok: true, value });
export const failedWith = <T>(problem: ReportProblem): Result<T> => ({ ok: false, problem });
export const UNAVAILABLE: ReportProblem = { kind: "unavailable" };

/** A report column that holds text; empty when it holds none. */
export const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

/** The values of one column over some rows, each once and none empty. */
export function distinctValues(rows: readonly ReportRow[], column: string): string[] {
  return [...new Set(rows.map((row) => textOf(row[column])).filter((value) => value !== ""))];
}
