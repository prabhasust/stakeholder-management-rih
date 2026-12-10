// F-027's dashboard routes (contracts/reports-bff.openapi.yaml). All three are reads made as the signed-in viewer:
//   GET /api/v1/dashboards                    getDashboardsAccess
//   GET /api/v1/dashboards/{view}             getDashboardView
//   GET /api/v1/dashboards/{view}/rows        listFigureRows
// Export and the board pack are in export-routes.ts.
import type { RegisterStorePort } from "../../../../connectors/record-store/port";
import { problemOfStoreFailure } from "../api/register-problems";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { checkedQuery } from "../api/risk-door-call";
import { issueCursor, readCursor, type CursorKey } from "../api/record-cursor";
import type { VerifiedClaims } from "../auth/token-verifier";
import { createRegisterReader, type RegisterReadServices } from "../register/register-reads";
import { figureRowOf, inPageOrder } from "./figure-rows";
import { FILTER_PARAMETERS, type ReportFilters } from "./filters";
import { buildReport, openDashboards, type ReportContext } from "./report-builder";
import { writeReportEntry, type ReportDoor, type ReportEntry } from "./report-log";
import { MOST_PAGE_SIZE, readDrillPageSize } from "./report-settings";
import type { ReportsServices, ViewId } from "./report-types";
import { dashboardViewOf, readFilterWords, recordsOfRows, recordsOfView, RESTRICTED_NOTE } from "./view-reply";

export type DashboardRoute =
  | { operation: "getDashboardsAccess" }
  | { operation: "getDashboardView" | "listFigureRows"; view: string };

const ADDRESS = /^\/api\/v1\/dashboards(?:\/([^/]+)(\/rows)?)?$/;

/** The route an address names; undefined for an address this feature does not serve. */
export function dashboardRouteOf(method: string, pathname: string): DashboardRoute | undefined {
  const match = method === "GET" ? ADDRESS.exec(pathname) : null;
  if (!match) return undefined;
  const [, view, rows] = match;
  if (view === undefined) return { operation: "getDashboardsAccess" };
  return { operation: rows ? "listFigureRows" : "getDashboardView", view };
}

export interface DashboardServices extends RegisterReadServices {
  reports: ReportsServices;
  cursorKey: CursorKey;
}

export interface DashboardCall {
  route: DashboardRoute;
  query: URLSearchParams;
  claims: VerifiedClaims;
  requestId: string;
  now: Date;
}

const VIEWS: readonly string[] = ["executive", "board", "engager"];
// The contract's FigureId.
const FIGURE = /^(key-relationships\/org:[0-9a-f-]{36}:(stakeholders|interactions|commitments)|current-risks\/band:[a-z0-9-]{1,40}|engagement-activity\/month:[0-9]{4}-(0[1-9]|1[0-2])|outstanding-commitments\/state:(open|in-progress|overdue)|escalated-risks\/escalated)$/;
const ESCALATED_FIGURE = "escalated-risks/escalated";
// The contract's maxItems of the escalated list.
const MOST_ESCALATED = 1_000;

const ok = (body: unknown): RegisterDoorOutcome => ({ kind: "ok", body });
const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const unavailable: RegisterDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };

/** The paging of a drill-through. The cursor holds where the next page starts, bound to the same request. */
interface PageRequest {
  figure: string;
  pageSize: number;
  cursor?: string;
}

function pageRequestOf(values: Record<string, string>, defaultSize: number): PageRequest | { field: string } {
  const figure = values.figure ?? "";
  if (!FIGURE.test(figure)) return { field: "figure" };
  const pageSize = values.pageSize === undefined ? defaultSize : Number(values.pageSize);
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MOST_PAGE_SIZE) return { field: "pageSize" };
  return { figure, pageSize, cursor: values.cursor };
}

/** Writes the request's one entry, and only then gives the reply (FR-014: no unlogged report). */
async function loggedReply(context: ReportContext, entry: ReportEntry, body: unknown): Promise<RegisterDoorOutcome> {
  const failure = await writeReportEntry(context.reader.request, entry);
  return failure ? { kind: "problem", problem: problemOfStoreFailure(failure, "many") } : ok(body);
}

const entryOf = (door: ReportDoor, view: ViewId, counted: ReportEntry["counted"], report: { viewer: ReportEntry["user"]; filters: ReportFilters; leftOut: number; live: ReportEntry["live"] }): ReportEntry =>
  ({ door, view, user: report.viewer, filters: report.filters, leftOut: report.leftOut, counted, live: report.live });

async function getDashboardsAccess(context: ReportContext, query: URLSearchParams): Promise<RegisterDoorOutcome> {
  const { refusal } = checkedQuery(query, []);
  if (refusal) return refusal;
  const opened = await openDashboards(context.reader);
  return opened.ok ? ok(opened.value.access) : { kind: "problem", problem: opened.problem };
}

async function getDashboardView(context: ReportContext, view: ViewId, query: URLSearchParams): Promise<RegisterDoorOutcome> {
  const { values, refusal } = checkedQuery(query, FILTER_PARAMETERS);
  if (refusal) return refusal;
  const built = await buildReport(context, view, values);
  if (!built.ok) return { kind: "problem", problem: built.problem };
  const report = built.value;
  const words = await readFilterWords(context.reader, report);
  if (!words.ok) return { kind: "problem", problem: words.problem };

  const reply = dashboardViewOf(view, report, words.value, context.reports.simulated);
  const escalated = report.areas.find((area) => area.area === "escalated-risks")?.figures[0]?.rows.length ?? 0;
  if (escalated > MOST_ESCALATED) return { kind: "problem", problem: { kind: "bad_data" } };
  return loggedReply(context, entryOf("dashboard-view", view, recordsOfView(report.areas), report), reply);
}

async function listFigureRows(context: ReportContext, view: ViewId, query: URLSearchParams, cursorKey: CursorKey): Promise<RegisterDoorOutcome> {
  const { values, refusal } = checkedQuery(query, [...FILTER_PARAMETERS, "figure", "pageSize", "cursor"]);
  if (refusal) return refusal;
  const page = pageRequestOf(values, await readDrillPageSize(context.reader));
  if ("field" in page) return refused(page.field);
  const built = await buildReport(context, view, values);
  if (!built.ok) return { kind: "problem", problem: built.problem };
  const report = built.value;

  const bound = { door: "dashboard-rows", view, figure: page.figure, filters: { ...report.filters }, pageSize: page.pageSize };
  const start = page.cursor === undefined ? "0" : readCursor(cursorKey, page.cursor, bound);
  if (start === undefined || !/^\d{1,7}$/.test(start)) return refused("cursor");
  // A figure of a hidden or unknown organisation has no rows, as one with nothing to count has none.
  const figure = report.areas.flatMap((area) => area.figures).find((candidate) => candidate.figureId === page.figure);
  const escalatedList = page.figure === ESCALATED_FIGURE;
  // The escalated list keeps the order of the view: newest escalation first.
  const ordered = escalatedList ? figure?.rows ?? [] : inPageOrder(figure?.rows ?? []);
  const rows = ordered.slice(Number(start), Number(start) + page.pageSize);
  const next = Number(start) + page.pageSize;

  const rowContext = { escalatedList, matrix: report.matrix, today: report.input.today };
  const reply = {
    figureId: page.figure,
    rows: rows.map((row) => figureRowOf(row, rowContext)),
    pageSize: page.pageSize,
    ...(next < ordered.length ? { nextCursor: issueCursor(cursorKey, String(next), bound) } : {}),
    restrictedNote: RESTRICTED_NOTE,
  };
  return loggedReply(context, entryOf("dashboard-drill", view, recordsOfRows(rows), report), reply);
}

/** One call of a dashboard route, for a signed-in user. */
export async function serveDashboards(services: DashboardServices, call: DashboardCall): Promise<RegisterDoorOutcome> {
  const { route, query, claims, requestId, now } = call;
  const registerStore: RegisterStorePort | undefined = services.access.registerStore;
  const reader = createRegisterReader(services, claims, requestId, registerStore);
  if (!reader) return unavailable;
  const context: ReportContext = { reports: services.reports, reader, claims, requestId, diagnostics: services.diagnostics, now };

  if (route.operation === "getDashboardsAccess") return getDashboardsAccess(context, query);
  if (!VIEWS.includes(route.view)) return refused("view");
  const view = route.view as ViewId;
  if (route.operation === "getDashboardView") return getDashboardView(context, view, query);
  return listFigureRows(context, view, query, services.cursorKey);
}
