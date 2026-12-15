// F-027's two export routes (contracts/reports-bff.openapi.yaml; FR-014, FR-017 to FR-020, FR-049):
//   POST /api/v1/dashboards/{view}/exports      exportDashboardView
//   POST /api/v1/dashboards/board/board-pack    produceBoardPack
// The file is made for the caller, logged, sent to the caller and nowhere else, and not kept (FR-019, D12).
import type { ServerResponse } from "node:http";
import type { IdempotentReplies } from "../api/idempotent-replies";
import { sendProblem } from "../api/problem";
import { problemOfStoreFailure } from "../api/register-problems";
import type { VerifiedClaims } from "../auth/token-verifier";
import { canberraDayOf } from "../interactions/canberra-day";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { exportContentOf, markingOf, type ExportContent, type Marking } from "./export-content";
import { FILTER_PARAMETERS, parseFilters } from "./filters";
import type { DashboardServices } from "./dashboard-routes";
import { docxOf } from "./ooxml/docx";
import { pptxOf } from "./ooxml/pptx";
import { xlsxOf } from "./ooxml/xlsx";
import { buildReport, openExport, type ReportContext } from "./report-builder";
import { writeReportEntry } from "./report-log";
import { readPeriodMonths } from "./report-settings";
import { failedWith, succeeded, UNAVAILABLE, type ReportProblem, type Result, type ViewId } from "./report-types";
import { dashboardViewOf, readFilterWords, recordsOfView } from "./view-reply";

const FORMATS = {
  xlsx: { write: xlsxOf, mediaType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  docx: { write: docxOf, mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  pptx: { write: pptxOf, mediaType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
} satisfies Record<string, { write: (content: ExportContent) => Buffer; mediaType: string }>;
type ExportFormat = keyof typeof FORMATS;

const VIEW_TITLES: Record<ViewId, string> = { executive: "Executive", board: "Board", engager: "Engager" };
/** The contract's maxLength of a file (data-model section 7). */
const MOST_FILE_BYTES = 20 * 1024 * 1024;
const TOO_LARGE = "The file would be too large. Narrow the filters and try again.";

export interface ExportRoute {
  operation: "exportDashboardView" | "produceBoardPack";
  view: string;
}

const EXPORTS_ADDRESS = /^\/api\/v1\/dashboards\/([^/]+)\/exports$/;
const BOARD_PACK_ADDRESS = "/api/v1/dashboards/board/board-pack";

/** The export route an address names; undefined for any other address or method. */
export function exportRouteOf(method: string, pathname: string): ExportRoute | undefined {
  if (method !== "POST") return undefined;
  if (pathname === BOARD_PACK_ADDRESS) return { operation: "produceBoardPack", view: "board" };
  const view = EXPORTS_ADDRESS.exec(pathname)?.[1];
  return view === undefined ? undefined : { operation: "exportDashboardView", view };
}

/**
 * What is kept of a first export for a repeat: never the file, nor any row (FR-015). A refusal is not kept: every repeat
 * is decided afresh, so a refused one is refused and logged again (constitution P7).
 */
export interface KeptExport {
  requestId: string;
}

export interface ExportReplies {
  kept: IdempotentReplies<KeptExport>;
  /** The requests still being served, so a second press while the first runs does not run again. */
  inFlight: Map<string, Promise<unknown>>;
}

export type ExportServices = Omit<DashboardServices, "cursorKey">;

export interface ExportCall {
  route: ExportRoute;
  claims: VerifiedClaims;
  requestId: string;
  idempotencyKey: string | undefined;
  body: unknown;
  now: Date;
}

interface ExportedFile {
  bytes: Buffer;
  format: ExportFormat;
  fileName: string;
  sensitivity: Marking;
}

export type ExportOutcome =
  | { kind: "file"; file: ExportedFile }
  /** A repeat of an export that succeeded: the first status and request identifier, and no file. */
  | { kind: "repeated"; requestId: string }
  | { kind: "problem"; problem: ReportProblem };

interface ExportInput {
  view: ViewId;
  format: ExportFormat;
  filters: Record<string, string>;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const holdsOnly = (value: Record<string, unknown>, names: readonly string[]) => Object.keys(value).every((name) => names.includes(name));
const hasKey = <Key extends string>(record: Record<Key, unknown>, name: unknown): name is Key => typeof name === "string" && Object.hasOwn(record, name);

/** The body and view of a request within the contract's limits, or the name of what is not. */
function inputOf(route: ExportRoute, body: unknown, today: string, periodMonths: number): ExportInput | { field: string } {
  if (!hasKey(VIEW_TITLES, route.view)) return { field: "view" };
  const isBoardPack = route.operation === "produceBoardPack";
  if (!isObject(body) || !holdsOnly(body, isBoardPack ? ["filters"] : ["format", "filters"])) return { field: "body" };
  const format = isBoardPack ? "pptx" : body.format;
  if (!hasKey(FORMATS, format)) return { field: "format" };
  const { filters } = body;
  if (!isObject(filters) || !holdsOnly(filters, FILTER_PARAMETERS) || !Object.values(filters).every((value) => typeof value === "string")) {
    return { field: "filters" };
  }
  const values = filters as Record<string, string>;
  const parsed = parseFilters(values, route.view, today, periodMonths);
  return "field" in parsed ? { field: parsed.field } : { view: route.view, format, filters: values };
}

/** Decides who is asking, reads the view afresh, writes the file and its log entry. */
async function makeFile(context: ReportContext, route: ExportRoute, input: ExportInput): Promise<Result<ExportedFile>> {
  const { view, format, filters } = input;
  // Decided before anything is read from the reporting service.
  const allowed = await openExport(context.reader, view);
  if (!allowed.ok) return allowed;
  const built = await buildReport(context, view, filters);
  if (!built.ok) return built;
  const report = built.value;
  const words = await readFilterWords(context.reader, report);
  if (!words.ok) return words;

  const isBoardPack = route.operation === "produceBoardPack";
  const counted = recordsOfView(report.areas);
  const content = exportContentOf(dashboardViewOf(view, report, words.value, context.reports.simulated), {
    title: isBoardPack ? "Board pack" : `Dashboards: ${VIEW_TITLES[view]} view`,
    sensitivity: markingOf(counted, report.live),
    connectorMode: context.reports.connectorMode,
  });
  const bytes = FORMATS[format].write(content);
  const isTooLarge = bytes.length > MOST_FILE_BYTES;

  // No file leaves without its entry (FR-014), and a file that is not sent is on the record as failed.
  const failure = await writeReportEntry(context.reader.request, {
    door: isBoardPack ? "board-pack" : "dashboard-export", view, format, user: report.viewer, filters: report.filters,
    leftOut: report.leftOut, counted, live: report.live, ...(isTooLarge ? { outcome: "failed" as const } : {}),
  });
  if (failure) return failedWith(problemOfStoreFailure(failure, "many"));
  if (isTooLarge) return failedWith({ kind: "bad_data", detail: TOO_LARGE });
  const name = isBoardPack ? "board-pack" : view;
  const fileName = `srih-${name}-${canberraDayOf(context.now)}.${format}`;
  return succeeded({ bytes, format, fileName, sensitivity: content.sensitivity });
}

const readerOf = (services: ExportServices, { claims, requestId }: ExportCall): RegisterReader | undefined =>
  createRegisterReader(services, claims, requestId, services.access.registerStore);

/**
 * A repeat of a successful export. The caller's right to export the view is decided now, before anything kept is given:
 * one whose right has gone is refused and logged like a first call.
 */
async function serveRepeat(services: ExportServices, call: ExportCall, view: ViewId, kept: KeptExport): Promise<ExportOutcome> {
  const reader = readerOf(services, call);
  if (!reader) return { kind: "problem", problem: UNAVAILABLE };
  const allowed = await openExport(reader, view);
  return allowed.ok ? { kind: "repeated", requestId: kept.requestId } : { kind: "problem", problem: allowed.problem };
}

async function serveFirst(services: ExportServices, call: ExportCall, input: ExportInput): Promise<ExportOutcome> {
  const { route, claims, requestId, now } = call;
  const reader = readerOf(services, call);
  if (!reader) return { kind: "problem", problem: UNAVAILABLE };
  const context: ReportContext = { reports: services.reports, reader, claims, requestId, diagnostics: services.diagnostics, now };
  const made = await makeFile(context, route, input);
  return made.ok ? { kind: "file", file: made.value } : { kind: "problem", problem: made.problem };
}

/**
 * One call of an export route. A repeat of a successful export with the same Idempotency-Key within 24 hours is decided
 * first; if still allowed it gets the first status and request identifier and is not logged again. The file itself was
 * not kept, so it is not sent again (BE-13, API-08).
 */
export async function serveExport(services: ExportServices, replies: ExportReplies, call: ExportCall): Promise<ExportOutcome> {
  const { route, claims, requestId, idempotencyKey, body, now } = call;
  if (!replies.kept.isValidKey(idempotencyKey)) return { kind: "problem", problem: { kind: "bad_request", field: "Idempotency-Key" } };
  const settings = readerOf(services, call);
  if (!settings) return { kind: "problem", problem: UNAVAILABLE };
  const input = inputOf(route, body, canberraDayOf(now), await readPeriodMonths(settings));
  if ("field" in input) return { kind: "problem", problem: { kind: "bad_request", field: input.field } };

  const address = `${route.operation} ${route.view}`;
  const flight = `${claims.oid} ${address} ${idempotencyKey.toLowerCase()}`;
  while (replies.inFlight.has(flight)) await replies.inFlight.get(flight);
  const kept = replies.kept.replayOf(claims.oid, address, idempotencyKey);
  if (kept) return serveRepeat(services, call, input.view, kept);

  const serving = serveFirst(services, call, input);
  replies.inFlight.set(flight, serving.catch(() => undefined));
  try {
    const outcome = await serving;
    // Only a file that left is kept: after a refusal or a "try again", a repeat is really tried again.
    if (outcome.kind === "file") replies.kept.keep(claims.oid, address, idempotencyKey, { requestId });
    return outcome;
  } finally {
    replies.inFlight.delete(flight);
  }
}

/** Sends the reply of an export. A report is not for any browser or proxy to keep. */
export function sendExport(response: ServerResponse, outcome: ExportOutcome, requestId: string): void {
  if (outcome.kind === "problem") {
    const { kind, retryAfterSeconds, field, detail } = outcome.problem;
    return sendProblem(response, kind, requestId, retryAfterSeconds, field, { detail });
  }
  response.statusCode = 200;
  response.setHeader("cache-control", "no-store");
  if (outcome.kind === "repeated") {
    response.setHeader("x-request-id", outcome.requestId);
    response.setHeader("content-length", 0);
    response.end();
    return;
  }
  const { bytes, format, fileName, sensitivity } = outcome.file;
  response.setHeader("x-request-id", requestId);
  response.setHeader("content-type", FORMATS[format].mediaType);
  response.setHeader("content-disposition", `attachment; filename="${fileName}"`);
  response.setHeader("x-srih-sensitivity", sensitivity);
  response.setHeader("content-length", bytes.length);
  response.end(bytes);
}
