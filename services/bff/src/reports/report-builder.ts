// F-027: one report request from the viewer's access to the counted figures (data-model section 4). The view, the
// drill-through and, later, the export and the board pack all start here, so none of them can count a row the others
// would not.
import { loggedAsOneRead, refuse } from "../access/access-logging-steps";
import type { AccessRequest } from "../access/access-request";
import { problemOfStoreFailure } from "../api/register-problems";
import type { VerifiedClaims } from "../auth/token-verifier";
import { canberraDayOf } from "../interactions/canberra-day";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import type { RegisterReader } from "../register/register-reads";
import type { RiskMatrix } from "../risks/rating-bands";
import { matrixInUse } from "../risks/risk-reference";
import type { UserAccess } from "../../../../packages/access-model";
import { areasOf, type Area, type CountingInput } from "./areas";
import { dashboardsAccessOf, viewsOf, type DashboardsAccess } from "./dashboard-views";
import { mayExportView } from "./export-right";
import { parseFilters, relationsOf, type OwnRecords, type ReportFilters } from "./filters";
import { readOwnRecords } from "./owner-filter";
import { countRestrictedLeftOut } from "./restricted-left-out";
import { readReportData, type ReportData } from "./report-reader";
import { shortened } from "./report-names";
import { readPeriodMonths } from "./report-settings";
import { failedWith, succeeded, UNAVAILABLE, type ReportsServices, type Result, type ViewId } from "./report-types";
import { keptRows, readLiveRecords, type LiveRecords } from "./row-check";

export interface ReportContext {
  reports: ReportsServices;
  /** F-006's reads as the signed-in viewer. */
  reader: RegisterReader;
  claims: VerifiedClaims;
  requestId: string;
  diagnostics: AccessDiagnostics;
  now: Date;
}

/** Everything one reply is made from. It lives for one request only. */
export interface Report {
  viewer: UserAccess;
  filters: ReportFilters;
  areas: Area[];
  /** The same figures with the role, topic and organisation filters off: what the filter choices are taken from. */
  input: CountingInput;
  live: LiveRecords;
  leftOut: number;
  refresh: ReportData["refresh"];
  matrix: RiskMatrix | null;
}

/** Records the refusal and gives the reply for it: 403, or log_unavailable when it cannot be recorded. */
async function refused(request: AccessRequest, action: "view" | "export" = "view"): Promise<Result<never>> {
  const operation = action === "view" ? "list" : "export";
  const failure = await refuse(request, operation, action, undefined, { allowed: false, reason: "no_role", receipt: "role" });
  return failedWith(problemOfStoreFailure(failure, "many"));
}

/** What the viewer's roles open; a refusal when they open nothing, or not the view asked for. */
export async function openDashboards(reader: RegisterReader, view?: ViewId): Promise<Result<{ viewer: UserAccess; access: DashboardsAccess }>> {
  const viewer = await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  // The settings could not be read: that is a store failure, not a viewer without access.
  if (settingsFailure) return failedWith(UNAVAILABLE);
  const access = dashboardsAccessOf(viewer);
  if (!access || (view !== undefined && !access.views.includes(view))) return refused(reader.request);
  return succeeded({ viewer, access });
}

/** Whether the viewer may export this view; a refusal, recorded as one of an export, when not (FR-017, FR-020). */
export async function openExport(reader: RegisterReader, view: ViewId): Promise<Result<UserAccess>> {
  const viewer = await reader.user();
  if (reader.settingsStoreFailure()) return failedWith(UNAVAILABLE);
  if (!mayExportView(viewer, viewsOf(viewer), view)) return refused(reader.request, "export");
  return succeeded(viewer);
}

interface HubReads {
  live: LiveRecords;
  own: OwnRecords;
  leftOut: number;
  matrix: RiskMatrix | null;
}

const NO_OWN_RECORDS: OwnRecords = { interaction: new Set(), commitment: new Set(), risk: new Set() };

/** What the hub reads from its own records for one report: the records as they are now, "Me" and what is left out. */
async function readHubRecords(context: ReportContext, viewer: UserAccess, filters: ReportFilters, data: ReportData): Promise<Result<HubReads>> {
  const { reader } = context;
  const [live, own, leftOut] = await Promise.all([
    readLiveRecords(reader, data.tables),
    filters.owner === "me" ? readOwnRecords(reader, viewer.hubUserId) : Promise.resolve(succeeded(NO_OWN_RECORDS)),
    countRestrictedLeftOut(reader, viewer, filters),
  ]);
  if (!live.ok) return live;
  if (!own.ok) return own;
  if (!leftOut.ok) return leftOut;
  return succeeded({ live: live.value, own: own.value, leftOut: leftOut.value, matrix: await matrixInUse(reader) });
}

/** Reads, checks, filters and counts one view for one viewer. Writes no entry: the caller logs what it gives. */
export async function buildReport(context: ReportContext, view: ViewId, values: Record<string, string>): Promise<Result<Report>> {
  const { reports, reader, claims, requestId, diagnostics, now } = context;
  const opened = await openDashboards(reader, view);
  if (!opened.ok) return opened;
  const { viewer } = opened.value;
  const today = canberraDayOf(now);
  const parsed = parseFilters(values, view, today, await readPeriodMonths(reader));
  if ("field" in parsed) return failedWith({ kind: "bad_request", field: parsed.field });
  const { filters } = parsed;

  const data = await readReportData(reports, claims, requestId);
  if (!data.ok) return data;
  // F-006 would write an entry for each of these reads; the request writes its one entry itself (report-log.ts).
  const read = await loggedAsOneRead(reader.request, "list", () => readHubRecords(context, viewer, filters, data.value), () => false);
  if (!("ok" in read)) return failedWith(problemOfStoreFailure(read, "many"));
  if (!read.ok) return read;
  const { live, own, leftOut, matrix } = read.value;

  const tables = keptRows(viewer, data.value.tables, live, () => diagnostics.record("access.mismatch", requestId));
  const input: CountingInput = {
    view, tables, filters, relations: relationsOf(tables), own, today, matrix,
    organisationNames: new Map([...live.organisation].map(([id, record]) => [id, shortened(record.name ?? "")])),
    escalatedNow: (riskId) => live.risk.get(riskId)?.escalated === true,
  };
  return succeeded({ viewer, filters, areas: areasOf(input), input, live, leftOut, refresh: data.value.refresh, matrix });
}
