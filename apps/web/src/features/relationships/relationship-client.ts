// F-025 T046 (FR-001, FR-024, NFR-INT-06; contracts/relationship-bff.openapi.yaml): the relationship screens' client. It
// calls only the backend-for-frontend's relationship doors. A write carries the user action's Idempotency-Key, reused by
// its retries. Nothing here holds a secret, a role name or a decision about access: the backend decides, and a reply that
// says `assessmentAccess: false` is shown as it is.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "./relationship-types";

type Schemas = components["schemas"];
export type AssessmentInput = Schemas["AssessmentInput"];
export type AssessmentEntry = Schemas["AssessmentEntry"];
export type StakeholderAssessmentsView = Schemas["StakeholderAssessmentsView"];
export type PriorityPage = Schemas["PriorityPage"];
export type PriorityRow = Schemas["PriorityRow"];
export type PriorityMapView = Schemas["PriorityMapView"];
export type MapPoint = Schemas["MapPoint"];
export type HeatMapView = Schemas["HeatMapView"];
export type PeoplePage = Schemas["PeoplePage"];
export type NeedsAttentionPage = Schemas["NeedsAttentionPage"];
export type RelationshipSettingsView = Schemas["RelationshipSettingsView"];
export type RelationshipStatus = Schemas["RelationshipStatus"];
export type AssessedStatus = Schemas["AssessedStatus"];
export type StakeholderRef = Schemas["StakeholderRef"];
export type StakeholderKind = components["parameters"]["Kind"];

/** The filters of the priority list and the map. Only the ones given are sent. */
export interface PriorityFilters {
  owner?: string;
  role?: string;
  organisation?: string;
  relationshipStatus?: AssessedStatus;
  power?: number;
  interest?: number;
}

export interface RelationshipClient {
  getStakeholderAssessments: (kind: StakeholderKind, id: string) => Promise<StakeholderAssessmentsView>;
  /** Records a new assessment. The same key on a retry gives the same saved assessment, never a second one. */
  recordAssessment: (kind: StakeholderKind, id: string, idempotencyKey: string, input: AssessmentInput) => Promise<StakeholderAssessmentsView>;
  listPriority: (query: PriorityFilters & { cursor?: string; pageSize?: number }) => Promise<PriorityPage>;
  getPriorityMap: (filters: PriorityFilters) => Promise<PriorityMapView>;
  getHeatMap: (filters: { owner?: string; role?: string }) => Promise<HeatMapView>;
  listHeatMapCell: (query: { organisation: string; column: RelationshipStatus; owner?: string; role?: string; cursor?: string; pageSize?: number }) => Promise<PeoplePage>;
  listNeedsAttention: (query: { cursor?: string; pageSize?: number }) => Promise<NeedsAttentionPage>;
  getRelationshipSettings: () => Promise<RelationshipSettingsView>;
}

export function createRelationshipClient(options: BackendDoorOptions): RelationshipClient {
  const send = backendDoor("/api/v1/relationships", options);
  const get = (path: string) => send(path, { method: "GET" });
  const assessmentsPath = (kind: StakeholderKind, id: string) => `/${kind}/${encodeURIComponent(id)}/assessments`;
  return {
    getStakeholderAssessments: async (kind, id) => (await get(assessmentsPath(kind, id))) as StakeholderAssessmentsView,
    recordAssessment: async (kind, id, idempotencyKey, input) =>
      (await send(assessmentsPath(kind, id), { method: "POST", headers: { "Idempotency-Key": idempotencyKey }, body: input })) as StakeholderAssessmentsView,
    listPriority: async (query) => (await get(`/priority${queryText({ ...query })}`)) as PriorityPage,
    getPriorityMap: async (filters) => (await get(`/priority/map${queryText({ ...filters })}`)) as PriorityMapView,
    getHeatMap: async (filters) => (await get(`/heat-map${queryText({ ...filters })}`)) as HeatMapView,
    listHeatMapCell: async (query) => (await get(`/heat-map/cell${queryText({ ...query })}`)) as PeoplePage,
    listNeedsAttention: async (query) => (await get(`/needs-attention${queryText({ ...query })}`)) as NeedsAttentionPage,
    getRelationshipSettings: async () => (await get("/settings")) as RelationshipSettingsView,
  };
}
