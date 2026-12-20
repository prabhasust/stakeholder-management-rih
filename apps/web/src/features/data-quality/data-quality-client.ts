// F-031 T068 (FR-001, FR-002, FR-006, FR-010, NFR-INT-06; contracts/data-quality-bff.openapi.yaml): the data quality screens' client.
// It calls only the backend-for-frontend's data quality doors, on the app's own origin, with the user's token. A write carries the user
// action's Idempotency-Key (reused by its retries) and the version it changes as If-Match. Types come from the generated contract file.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "./data-quality-types";

type Schemas = components["schemas"];
export type DataQualitySummary = Schemas["DataQualitySummary"];
export type DataQualityItem = Schemas["DataQualityItem"];
export type DataQualityPageOfItems = Schemas["DataQualityPage"];
export type RecordDataQuality = Schemas["RecordDataQuality"];
export type StewardCandidates = Schemas["StewardCandidates"];
export type HubUserRef = Schemas["HubUserRef"];
export type ListId = DataQualityPageOfItems["list"];
export type ViewId = DataQualitySummary["view"];
export type RecordTypeName = Schemas["RecordTypeName"];

/** The five lists in the order the page shows its tabs. */
export const LIST_IDS: readonly ListId[] = ["reviews-due", "stale", "unverified", "no-steward", "leaver-handover"];

export interface DataQualityClient {
  getSummary: (view?: ViewId) => Promise<DataQualitySummary>;
  listItems: (list: ListId, query: { view?: ViewId; cursor?: string; pageSize?: number }) => Promise<DataQualityPageOfItems>;
  getRecord: (recordType: RecordTypeName, id: string) => Promise<RecordDataQuality>;
  listCandidates: (recordType: RecordTypeName, id: string) => Promise<StewardCandidates>;
  assignSteward: (recordType: RecordTypeName, id: string, steward: string, version: string, idempotencyKey: string) => Promise<RecordDataQuality>;
  recertify: (recordType: RecordTypeName, id: string, version: string, idempotencyKey: string) => Promise<RecordDataQuality>;
}

export function createDataQualityClient(options: BackendDoorOptions): DataQualityClient {
  const send = backendDoor("/api/v1/data-quality", options);
  const recordPath = (recordType: RecordTypeName, id: string) => `/records/${recordType}/${encodeURIComponent(id)}`;
  return {
    getSummary: async (view) => (await send(queryText({ view }), { method: "GET" })) as DataQualitySummary,
    listItems: async (list, query) => (await send(`/lists/${list}${queryText({ ...query })}`, { method: "GET" })) as DataQualityPageOfItems,
    getRecord: async (recordType, id) => (await send(recordPath(recordType, id), { method: "GET" })) as RecordDataQuality,
    listCandidates: async (recordType, id) => (await send(`${recordPath(recordType, id)}/steward-candidates`, { method: "GET" })) as StewardCandidates,
    assignSteward: async (recordType, id, steward, version, idempotencyKey) =>
      (await send(`${recordPath(recordType, id)}/steward`, {
        method: "PUT", headers: { "Idempotency-Key": idempotencyKey, "If-Match": version }, body: { steward },
      })) as RecordDataQuality,
    recertify: async (recordType, id, version, idempotencyKey) =>
      (await send(`${recordPath(recordType, id)}/recertify`, {
        method: "POST", headers: { "Idempotency-Key": idempotencyKey, "If-Match": version },
      })) as RecordDataQuality,
  };
}
