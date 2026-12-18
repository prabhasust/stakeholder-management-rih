// WorkbooksPort 1.0.0: what the hub may ask the Excel workbooks connector, CON-07 (FR-002, FR-030, FR-033 to FR-043;
// S/contracts/notes-workbooks-ports.md). Only hub types leave the port: no Graph name, id or shape comes out of it.
// The port reads one named table from a file in the signed-in user's own drive, and writes the export workbook. There
// is deliberately no delete, no other drive or user, no sharing and no change notification (P-05).
import type { ConnectorResult } from "../shared/result";
import type { RequestContext } from "../shared/request-context";
import type { ConnectorIdentity } from "../shared/types";

/**
 * Who is calling and with which token. The same shape as CON-02's CallContext; it is declared again here because one
 * connector may not import another (`connectors-are-independent`).
 */
export interface CallContext {
  /** Must be `signed-in`; a service identity is refused before any request (DEC-F033-04). */
  identity: ConnectorIdentity;
  /** The signed-in user's own delegated token, 1 to 8,192 characters. Never logged or kept. */
  userToken: string;
  /** The request identifier, sent to Graph as `client-request-id`. */
  requestContext: RequestContext;
}

/** A cell as the hub holds it: text, a number, a yes/no, or empty. */
export type CellValue = string | number | boolean | null;

/** A column the caller may read, with its data class. The class decides whether SYS-022 may carry it (FR-034). */
export interface AllowedColumn {
  header: string;
  dataClass: string;
}

export interface WorkbookRow {
  /** The row's position in the table, from 0. */
  rowIndex: number;
  /** One value for each column of the result, in the same order. */
  values: CellValue[];
}

/** A table as `readTable` returns it: the readable columns only. */
export interface WorkbookTable {
  table: string;
  /** The columns read, in table order. */
  columns: string[];
  /** The table's other columns, by name only: they were not read and none of their values is here (FR-003, FR-034). */
  omittedColumns: string[];
  rows: WorkbookRow[];
}

/** What a list export writes (`writeListTable`, built by T072). */
export interface WriteListRequest {
  path: string;
  list: { columns: Array<{ header: string; dataClass: string }>; rows: CellValue[][] };
  about: Array<[item: string, value: string]>;
  replaceExisting: boolean;
}

export interface WrittenWorkbook {
  path: string;
  rowCount: number;
  /** Columns left out because their class may not go to SYS-022, by name only. */
  omittedColumns: string[];
  /** Where a person opens the workbook: an `https://` address, or absent when the drive gave none. */
  openUrl?: string;
}

/** What `health()` reports: from a TLS connect only, never a drive read. */
export interface HealthReport {
  state: "available" | "unavailable";
  breaker: "closed" | "open";
}

/** The operation names a caller may use, in the order of the port contract. */
export const WORKBOOKS_PORT_CAPABILITIES = ["readTable", "writeListTable", "health", "capabilities"] as const;
export type WorkbooksCapability = (typeof WORKBOOKS_PORT_CAPABILITIES)[number];

export interface WorkbooksPort {
  /**
   * Reads one named table from a file in the caller's own drive: at most 2,000 rows and 60 columns. A column that is
   * not in `allowedColumns`, or whose class SYS-022 does not carry, is not read. A missing file or table, and another
   * user's file, are `not_found`; a larger table is `bad_data` with rule `too_large`.
   */
  readTable(context: CallContext, path: string, table: string, allowedColumns: readonly AllowedColumn[]): Promise<ConnectorResult<WorkbookTable>>;
  /** Writes a list as a table in the caller's own drive (T072). Until then it refuses `unavailable` and sends nothing. */
  writeListTable(context: CallContext, request: WriteListRequest): Promise<ConnectorResult<WrittenWorkbook>>;
  health(): Promise<HealthReport>;
  capabilities(): readonly WorkbooksCapability[];
}
