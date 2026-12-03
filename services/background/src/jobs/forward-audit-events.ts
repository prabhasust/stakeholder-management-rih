// The forward job (FR-016, FR-021, FR-023): reads the Microsoft 365 audit events through CON-12 from the last window that
// worked and queues each one in the outbox. It sends nothing itself: the dispatch job is the one sender, so an audit event
// follows the same no-loss path as every other event. It runs on the reconcile interval and makes no business decision.
import { createAuditForwarder, type AuditForwarderDependencies } from "../../../../packages/security-domain/src/events/audit-forwarding";
import { type JobLogger, logRun, logToStandardError } from "./job-log";

export interface ForwardAuditEventsDependencies extends AuditForwarderDependencies {
  /** For the run team: told when a run fails. Receives text with no event content. */
  reportToRunTeam?: (message: string) => void;
  /** Told once for each run, with counts only (job-log.ts). */
  log?: JobLogger;
}

export interface ForwardSummary {
  queued: number;
}

function writeToStandardError(message: string): void {
  process.stderr.write(`${message}\n`);
}

/**
 * Makes the job. The window the next run reads from is kept inside it, so one job is made and run many times.
 * A run that fails leaves the window where it was and the error goes to the caller.
 */
export function createForwardAuditEvents(dependencies: ForwardAuditEventsDependencies): { runOnce(): Promise<ForwardSummary> } {
  const forwarder = createAuditForwarder(dependencies);
  return {
    runOnce: () => logRun(dependencies.log, "forward-audit-events", "forward", async () => ({ queued: await forwarder.forwardOnce() }), (summary) => ({
      outcome: "ok",
      counts: { queued: summary.queued },
    })),
  };
}

/** Runs the job on the reconcile interval, never twice at once. `stop()` ends it. */
export function startForwardAuditEvents(dependencies: ForwardAuditEventsDependencies, reconcileIntervalSeconds: number): { stop(): void } {
  const job = createForwardAuditEvents({ log: logToStandardError, ...dependencies });
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    job.runOnce()
      .catch(() => (dependencies.reportToRunTeam ?? writeToStandardError)("forward-audit-events: a run failed; the window did not move"))
      .finally(() => {
        running = false;
      });
  }, reconcileIntervalSeconds * 1000);
  return { stop: () => clearInterval(timer) };
}
