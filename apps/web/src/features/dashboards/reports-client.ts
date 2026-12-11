// F-027 T041, T051 (FR-001, FR-003, FR-007, FR-017, FR-020; contracts/reports-bff.openapi.yaml): the Dashboards screen's
// client. It calls only the backend-for-frontend's dashboard doors; nothing is read from the reporting service by the
// browser.
import { backendDoor, queryText, type BackendDoorOptions } from "../../shared/records/backend-door";
import { problemFromReply, RecordsProblem } from "../../shared/records/records-client";
import { newRequestId } from "../../shared/request-id";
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
export type ExportFormat = Schemas["ExportFormat"];
/** A finished export or board pack, with the name the backend gave it. */
export interface ReportFile {
  fileName: string;
  content: Blob;
}

export interface ReportsClient {
  getDashboardsAccess: () => Promise<DashboardsAccess>;
  getDashboardView: (view: ViewId, filters: ViewFilters) => Promise<DashboardView>;
  listFigureRows: (view: ViewId, figureId: string, filters: ViewFilters, cursor?: string) => Promise<FigureRowsPage>;
  /** Each call is one press: it carries its own `Idempotency-Key`. */
  exportDashboardView: (view: ViewId, format: ExportFormat, filters: ViewFilters) => Promise<ReportFile>;
  produceBoardPack: (filters: ViewFilters) => Promise<ReportFile>;
}

const BASE = "/api/v1/dashboards";

/** Asks for a file. The shared sender reads only JSON, so a download has its own request. */
async function requestFile(options: BackendDoorOptions, path: string, body: unknown): Promise<ReportFile> {
  const headers = {
    Authorization: `Bearer ${await options.getToken()}`, "Content-Type": "application/json",
    "X-Request-Id": newRequestId(), "Idempotency-Key": newRequestId(),
  };
  const doFetch = options.fetchImpl ?? fetch;
  let reply: Response;
  try {
    reply = await doFetch(`${BASE}${path}`, { method: "POST", headers, body: JSON.stringify(body) });
  } catch {
    throw new RecordsProblem("no_answer");
  }
  if (!reply.ok) {
    const problem = await problemFromReply(reply);
    if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
    throw problem;
  }
  // A reply with no file name holds no file: nothing is saved.
  const fileName = /filename="([^"]+)"/.exec(reply.headers.get("content-disposition") ?? "")?.[1];
  if (fileName === undefined) throw new RecordsProblem("unavailable");
  return { fileName, content: await reply.blob() };
}

/** The client of the signed-in user. Every call throws F-013's RecordsProblem on a refusal or a failure. */
export function createReportsClient(options: BackendDoorOptions): ReportsClient {
  const send = backendDoor(BASE, options);
  const get = (path: string) => send(path, { method: "GET" });
  return {
    getDashboardsAccess: async () => (await get("")) as DashboardsAccess,
    getDashboardView: async (view, filters) => (await get(`/${view}${queryText({ ...filters })}`)) as DashboardView,
    listFigureRows: async (view, figureId, filters, cursor) =>
      (await get(`/${view}/rows${queryText({ figure: figureId, ...filters, cursor })}`)) as FigureRowsPage,
    exportDashboardView: (view, format, filters) => requestFile(options, `/${view}/exports`, { format, filters }),
    produceBoardPack: (filters) => requestFile(options, "/board/board-pack", { filters }),
  };
}
