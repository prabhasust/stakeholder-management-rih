// The Migration review screens' client (F-033 contracts/migration-bff.openapi.yaml; NFR-INT-06). It calls only the backend-for-
// frontend, as every feature client does (`backendDoor`), so a failure is the records client's `RecordsProblem`; for a 409 the
// problem's `detail` is the refusal code (spreadsheet_first, exceptions_open, batch_closed). A write carries the action's
// Idempotency-Key, and a change to one row or the sign-off carries the version it read as If-Match.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { WriteAction } from "../../shared/records/records-client";
import type { components } from "./migration-types";

type Schemas = components["schemas"];
export type MigrationBatch = Schemas["MigrationBatch"];
export type MigrationRow = Schemas["MigrationRow"];
export type MappingTemplate = Schemas["MappingTemplate"];
export type BatchStart = Schemas["BatchStart"];
export type BatchSource = Schemas["BatchSource"];
export type BatchStatus = Schemas["BatchStatus"];
export type RowAction = Schemas["RowAction"];
export type StepProgress = Schemas["StepProgress"];
export type ConflictLine = Schemas["ConflictLine"];
export type ReconciliationReport = Schemas["ReconciliationReport"];

export type RowView = "all" | "exceptions" | "loaded" | "merged" | "rejected";

export interface MigrationClient {
  listTemplates: () => Promise<MappingTemplate[]>;
  listBatches: (cursor?: string) => Promise<{ batches: MigrationBatch[]; nextCursor?: string }>;
  startBatch: (action: WriteAction, body: BatchStart) => Promise<MigrationBatch>;
  getBatch: (id: string) => Promise<MigrationBatch>;
  listRows: (id: string, view: RowView, cursor?: string) => Promise<{ rows: MigrationRow[]; nextCursor?: string }>;
  checkStep: (action: WriteAction, id: string) => Promise<StepProgress>;
  loadStep: (action: WriteAction, id: string) => Promise<StepProgress>;
  actOnRow: (action: WriteAction, id: string, row: MigrationRow, body: RowAction) => Promise<MigrationRow>;
  getConflicts: (id: string, cursor?: string) => Promise<{ lines: ConflictLine[]; nextCursor?: string }>;
  getReconciliation: (id: string) => Promise<ReconciliationReport>;
  signOff: (action: WriteAction, batch: MigrationBatch) => Promise<{ id: string; version: string }>;
}

const PAGE_SIZE = 25;

export function createMigrationClient(signIn: BackendDoorOptions): MigrationClient {
  const send = backendDoor("/api/v1/migration", signIn);
  const get = <Reply>(path: string) => send(path, { method: "GET" }) as Promise<Reply>;
  const batchPath = (id: string, part = "") => `/batches/${encodeURIComponent(id)}${part}`;
  const keyed = (action: WriteAction, version?: string): Record<string, string> =>
    version === undefined ? { "Idempotency-Key": action.idempotencyKey } : { "Idempotency-Key": action.idempotencyKey, "If-Match": version };
  return {
    listTemplates: async () => (await get<{ templates: MappingTemplate[] }>("/templates")).templates,
    listBatches: (cursor) => get(`/batches${queryText({ pageSize: PAGE_SIZE, cursor })}`),
    startBatch: (action, body) => send("/batches", { method: "POST", headers: keyed(action), body }) as Promise<MigrationBatch>,
    getBatch: (id) => get(batchPath(id)),
    listRows: (id, view, cursor) => get(batchPath(id, `/rows${queryText({ view, pageSize: PAGE_SIZE, cursor })}`)),
    checkStep: (action, id) => send(batchPath(id, "/check"), { method: "POST", headers: keyed(action) }) as Promise<StepProgress>,
    loadStep: (action, id) => send(batchPath(id, "/load"), { method: "POST", headers: keyed(action) }) as Promise<StepProgress>,
    actOnRow: (action, id, row, body) =>
      send(batchPath(id, `/rows/${encodeURIComponent(row.id)}/action`), { method: "POST", headers: keyed(action, row.version), body }) as Promise<MigrationRow>,
    getConflicts: (id, cursor) => get(batchPath(id, `/conflicts${queryText({ pageSize: PAGE_SIZE, cursor })}`)),
    getReconciliation: (id) => get(batchPath(id, "/reconciliation")),
    signOff: (action, batch) => send(batchPath(batch.id, "/sign-off"), { method: "POST", headers: keyed(action, batch.version) }) as Promise<{ id: string; version: string }>,
  };
}
