// The reconcile job (FR-001, FR-003, FR-005, FR-007, NFR-INT-03): on the reconcile interval it reads the privileged
// access tool, applies the hub's own rules, and queues events. It decides nothing itself: the rules are in
// packages/security-domain. A failure of the tool never stops the pass, and nothing it does is lost by running again.
import { knownToolRequests, reportRefusedAttempt, reportUnmatched } from "../../../../packages/security-domain/src/elevation/approval-attempts";
import type { ApprovalGroups } from "../../../../packages/security-domain/src/elevation/approval-check";
import type { ElevationDependencies } from "../../../../packages/security-domain/src/elevation/elevation-events";
import { readFeed } from "../../../../packages/security-domain/src/elevation/read-feed";
import { reconcileElevations, type ReconcileSummary } from "../../../../packages/security-domain/src/elevation/reconcile";
import type { PrivilegedAccessPort, ReadCursorStore } from "../../../../packages/security-domain/src/ports";
import { type JobLogger, logRun, logToStandardError } from "./job-log";

export interface ReconcileOnceDependencies extends ElevationDependencies {
  port: PrivilegedAccessPort;
  cursors: ReadCursorStore;
  settings: ApprovalGroups;
  /** Told when a list cannot be read and a person must act. Receives text with no record content. */
  reportToRunTeam?: (message: string) => void;
  /** Told once for each run, with counts only (job-log.ts). */
  log?: JobLogger;
}

export interface ReconcileOnceResult extends ReconcileSummary {
  unmatched: number;
  refusedAttempts: number;
  /** Lists that could not be read this pass; they are read again next time. */
  feedsFailed: number;
}

function writeToStandardError(message: string): void {
  process.stderr.write(`${message}\n`);
}

/** One pass: the elevations, then the tool's list of requests, then its list of refused approvals. Logs the run when `log` is given. */
export function reconcileOnce(dependencies: ReconcileOnceDependencies): Promise<ReconcileOnceResult> {
  return logRun(dependencies.log, "reconcile-elevations", "reconcile", () => runReconcile(dependencies), (result) => ({
    outcome: result.feedsFailed + result.toolFailures > 0 ? "partial" : "ok",
    counts: { ...result },
  }));
}

async function runReconcile(dependencies: ReconcileOnceDependencies): Promise<ReconcileOnceResult> {
  const { port, cursors, clock } = dependencies;
  const reportToRunTeam = dependencies.reportToRunTeam ?? writeToStandardError;
  const result: ReconcileOnceResult = {
    ...(await reconcileElevations(dependencies, port, dependencies.settings)),
    unmatched: 0,
    refusedAttempts: 0,
    feedsFailed: 0,
  };

  const known = await knownToolRequests(dependencies);
  try {
    await readFeed("requests", cursors, clock, (cursor, pageToken) => port.listChangedAfter(cursor, pageToken), async (item) => {
      if (await reportUnmatched(dependencies, known, item)) result.unmatched += 1;
    });
  } catch {
    result.feedsFailed += 1;
    reportToRunTeam("reconcile-elevations: the tool's request list could not be read; it is read again next pass");
  }

  try {
    await readFeed("approval_attempts", cursors, clock, (cursor, pageToken) => port.listRefusedApprovalAttempts(cursor, pageToken), async (attempt) => {
      if (await reportRefusedAttempt(dependencies, known, attempt)) result.refusedAttempts += 1;
    });
  } catch {
    result.feedsFailed += 1;
    reportToRunTeam("reconcile-elevations: the tool's list of refused approvals could not be read; it is read again next pass");
  }
  return result;
}

/** Runs the job on the reconcile interval, never twice at once. `stop()` ends it. */
export function startReconcileElevations(
  dependencies: ReconcileOnceDependencies,
  reconcileIntervalSeconds: number,
): { stop(): void } {
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    reconcileOnce({ log: logToStandardError, ...dependencies })
      .catch(() => (dependencies.reportToRunTeam ?? writeToStandardError)("reconcile-elevations: a run failed; it runs again next interval"))
      .finally(() => {
        running = false;
      });
  }, reconcileIntervalSeconds * 1000);
  return { stop: () => clearInterval(timer) };
}
