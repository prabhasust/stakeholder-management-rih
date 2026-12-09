// F-023 T040 (FR-024, NFR-INT-06; contracts/risk-bff.openapi.yaml): the risk screens' client. It calls only the
// backend-for-frontend's risk doors. A write carries the user action's Idempotency-Key, reused by its retries, and the
// version it changes as If-Match.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "./risk-types";

type Schemas = components["schemas"];
export type RiskRow = Schemas["RiskRow"];
export type RiskPage = Schemas["RiskPage"];
export type RiskMatrixView = Schemas["RiskMatrixView"];
export type MatrixCell = Schemas["MatrixCell"];
export type RiskRecordView = Schemas["RiskRecordView"];
export type RiskSettingsView = Schemas["RiskSettingsView"];
export type EscalationResult = Schemas["EscalationResult"];
export type LinkedPerson = Schemas["LinkedPerson"];
export type RelatedRecord = Schemas["RelatedRecord"];
export type EscalationEntry = Schemas["EscalationEntry"];
export type RiskCreate = Schemas["RiskCreate"];
export type RiskChange = Schemas["RiskChange"];
export type EscalationLevel = Schemas["EscalationLevel"];

/** The register's and the matrix's filters (listRisks, getRiskMatrix). Only the ones given are sent. */
export interface RiskFilters {
  owner?: string;
  status?: "open" | "closed" | "all";
  escalated?: boolean;
  level?: EscalationLevel;
  category?: string;
  band?: string;
  role?: string;
  q?: string;
  likelihood?: number;
  consequence?: number;
}

export interface RiskListQuery extends RiskFilters {
  cursor?: string;
  pageSize?: number;
}

/** One write to a risk door: its path under `/api/v1/risks`, method, body and the version it changes, if any. */
export interface RiskWrite {
  method: "POST" | "PUT" | "PATCH";
  path: string;
  body?: unknown;
  ifMatch?: string;
}

export interface RiskClient {
  listRisks: (query: RiskListQuery) => Promise<RiskPage>;
  getRiskMatrix: (filters: RiskFilters) => Promise<RiskMatrixView>;
  listEscalatedRisks: (query: { level?: EscalationLevel; cursor?: string }) => Promise<RiskPage>;
  getRiskSettings: () => Promise<RiskSettingsView>;
  getRisk: (id: string) => Promise<RiskRecordView>;
  sendWrite: (idempotencyKey: string, write: RiskWrite) => Promise<unknown>;
}

export function createRiskClient(options: BackendDoorOptions): RiskClient {
  const send = backendDoor("/api/v1/risks", options);
  const get = (path: string) => send(path, { method: "GET" });
  return {
    listRisks: async (query) => (await get(queryText({ ...query }))) as RiskPage,
    getRiskMatrix: async (filters) => (await get(`/matrix${queryText({ ...filters })}`)) as RiskMatrixView,
    listEscalatedRisks: async (query) => (await get(`/escalated${queryText({ ...query })}`)) as RiskPage,
    getRiskSettings: async () => (await get("/settings")) as RiskSettingsView,
    getRisk: async (id) => (await get(`/${encodeURIComponent(id)}`)) as RiskRecordView,
    sendWrite: (idempotencyKey, write) => {
      const headers: Record<string, string> = { "Idempotency-Key": idempotencyKey };
      if (write.ifMatch !== undefined) headers["If-Match"] = write.ifMatch;
      return send(write.path, { method: write.method, headers, body: write.body });
    },
  };
}
