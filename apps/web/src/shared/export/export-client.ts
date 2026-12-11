// The export client (F-033 contracts/migration-bff.openapi.yaml listExportableLists, exportListToExcel, refreshListWorkbook; NFR-INT-06).
// It calls only the backend-for-frontend, as every feature client does, so a failure is the records client's `RecordsProblem`. Each
// export or refresh is a new action and carries its own Idempotency-Key. No workbook address is ever sent: the backend makes it.
// The shapes are the contract's `ExportRequest`, `RefreshRequest` and `ExportResult`, written here because a shared block does not
// import from a feature.
import { backendDoor, type BackendDoorOptions } from "../records/backend-door";
import type { WriteAction } from "../records/records-client";

/** What the user said about the list: the filters, keyword and sort of the page they are on. */
export interface ExportQuery {
  filters?: Record<string, string>;
  search?: string;
  sort?: string;
}

export interface ExportRequest {
  listId: string;
  query?: ExportQuery;
  confirmReplace?: boolean;
}

export interface RefreshRequest {
  listId: string;
  confirmReplace: boolean;
}

export interface ExportResult {
  listId: string;
  workbookName: string;
  /** An `https://` address, or empty. */
  openUrl?: string | null;
  rowCount: number;
  leftOutColumns: string[];
  leftOutRowCount: number;
  refreshed: boolean;
}

export interface ExportClient {
  /** The ids of the lists this user may export now. */
  listExportable: () => Promise<string[]>;
  exportList: (action: WriteAction, request: ExportRequest) => Promise<ExportResult>;
  refreshList: (action: WriteAction, request: RefreshRequest) => Promise<ExportResult>;
}

export function createExportClient(signIn: BackendDoorOptions): ExportClient {
  const send = backendDoor("/api/v1/exports", signIn);
  return {
    listExportable: async () => ((await send("/lists", { method: "GET" })) as { lists: string[] }).lists,
    exportList: (action, request) => send("", { method: "POST", headers: { "Idempotency-Key": action.idempotencyKey }, body: request }) as Promise<ExportResult>,
    refreshList: (action, request) => send("/refresh", { method: "POST", headers: { "Idempotency-Key": action.idempotencyKey }, body: request }) as Promise<ExportResult>,
  };
}
