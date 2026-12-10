// The last-refresh status of one run of the reports mock (RPT-08; IT-111). The real service has no way to set it, so the
// route that does is the mock's own and for tests and scenarios only.
import { vendorError, type MockReply } from "./faults";
import type { ReportsRunState } from "./run-state";

export const REFRESH_STATUS_PATH = /^\/_srih\/runs\/([^/]+)\/refresh-status$/;

/** `PUT /_srih/runs/{runId}/refresh-status` with `{ "status": "Failed" | "Completed" }`. The end time is kept. */
export function setRefreshStatus(state: ReportsRunState, body: unknown): MockReply {
  const fields = typeof body === "object" && body !== null ? body as Record<string, unknown> : {};
  const status = fields.status;
  if (Object.keys(fields).length !== 1 || (status !== "Failed" && status !== "Completed")) {
    return vendorError(400, "BadRequest", "The status is Completed or Failed.");
  }
  state.refresh = { ...state.refresh, status };
  return { status: 200, body: { status } };
}
