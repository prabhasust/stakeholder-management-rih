// F-027 T041 (FR-001, FR-003, FR-007; contracts/reports-bff.openapi.yaml): the Dashboards screen's client. It calls only
// the backend-for-frontend's dashboard doors; nothing is read from the reporting service by the browser.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "./reports-types";

type Schemas = components["schemas"];
export type ViewId = Schemas["ViewId"];
export type DashboardsAccess = Schemas["DashboardsAccess"];
export type DashboardView = Schemas["DashboardView"];
export type AreaId = Schemas["AreaId"];
export type Figure = Schemas["Figure"];
export type FilterChoices = Schemas["FilterChoices"];
export type EscalatedRiskRow = Schemas["EscalatedRiskRow"];
export type FigureRowsPage = Schemas["FigureRowsPage"];
/** The five filters of a request. One left out is not sent, so the backend applies its own default (FR-004). */
export type ViewFilters = Schemas["DashboardFilters"];

export interface ReportsClient {
  getDashboardsAccess: () => Promise<DashboardsAccess>;
  getDashboardView: (view: ViewId, filters: ViewFilters) => Promise<DashboardView>;
  listFigureRows: (view: ViewId, figureId: string, filters: ViewFilters, cursor?: string) => Promise<FigureRowsPage>;
}

/** The client of the signed-in user. Every call throws F-013's RecordsProblem on a refusal or a failure. */
export function createReportsClient(options: BackendDoorOptions): ReportsClient {
  const send = backendDoor("/api/v1/dashboards", options);
  const get = (path: string) => send(path, { method: "GET" });
  return {
    getDashboardsAccess: async () => (await get("")) as DashboardsAccess,
    getDashboardView: async (view, filters) => (await get(`/${view}${queryText({ ...filters })}`)) as DashboardView,
    listFigureRows: async (view, figureId, filters, cursor) =>
      (await get(`/${view}/rows${queryText({ figure: figureId, ...filters, cursor })}`)) as FigureRowsPage,
  };
}
