// Serves POST /api/v1/access-log/exports (F-006 T089; contracts/access-bff.openapi.yaml exportAccessReport): the
// Idempotency-Key the contract requires, then the export (access-report-export.ts), then the reply. A repeat with the
// same key within 24 hours gets the first reply before any decision, store call, entry or event, so it is never logged
// twice (BE-13, API-08), as for the settings and scope changes.
import type { ServerResponse } from "node:http";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { AccessReportExport, ExportOutcome } from "./access-report-export";
import type { IdempotentReplies } from "./idempotent-replies";
import type { BackendAccessServices } from "./me-access-route";
import { sendProblem, type ProblemKind } from "./problem";

const EXPORT_ROUTE = "POST /api/v1/access-log/exports";
/** A reply that says try again is not kept: a repeat must really be tried again. */
const RETRY_PROBLEMS: readonly ProblemKind[] = ["unavailable", "log_unavailable", "throttled"];

export interface ReportExportRequest {
  claims: VerifiedClaims;
  requestId: string;
  idempotencyKey: string | undefined;
  body: unknown;
}

export async function serveReportExport(
  response: ServerResponse, services: BackendAccessServices, route: { exporter: AccessReportExport; replies: IdempotentReplies<ExportOutcome> },
  request: ReportExportRequest,
): Promise<void> {
  const { claims, requestId, idempotencyKey } = request;
  if (!route.replies.isValidKey(idempotencyKey)) return sendProblem(response, "bad_request", requestId, undefined, "Idempotency-Key");
  let outcome = route.replies.replayOf(claims.oid, EXPORT_ROUTE, idempotencyKey);
  if (outcome === undefined) {
    outcome = await route.exporter.exportPage(services, claims, requestId, request.body);
    const isFinal = outcome.kind !== "problem" || !RETRY_PROBLEMS.includes(outcome.problem);
    if (isFinal) route.replies.keep(claims.oid, EXPORT_ROUTE, idempotencyKey, outcome);
  }
  if (outcome.kind === "problem") return sendProblem(response, outcome.problem, requestId, outcome.retryAfterSeconds, outcome.field);
  sendReportPage(response, outcome, requestId);
}

/** One CSV page. The report is a copy of who read what, so no browser or proxy keeps it (L-07). */
function sendReportPage(response: ServerResponse, page: { text: string; continuationToken?: string }, requestId: string): void {
  response.statusCode = 200;
  response.setHeader("content-type", "text/csv; charset=utf-8");
  response.setHeader("x-request-id", requestId);
  response.setHeader("cache-control", "no-store");
  if (page.continuationToken !== undefined) response.setHeader("x-continuation-token", page.continuationToken);
  response.end(page.text);
}
