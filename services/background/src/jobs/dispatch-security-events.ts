// The dispatch job (FR-012, FR-023, NFR-INT-03): sends the events waiting in the outbox to the monitoring tool.
// It runs on the reconcile interval. An event is only ever marked delivered after the tool has acknowledged it,
// so a failure of any length loses nothing. It makes no business decision: it sends, records and reports.
import { idempotencyKeyForBatch } from "../../../../connectors/security-monitoring/mapping";
import {
  holdEntries,
  listDueBatch,
  markDelivered,
  scheduleRetry,
} from "../../../../packages/security-domain/src/events/outbox";
import type {
  Clock,
  ErrorCategory,
  SecurityEventOutbox,
  SecurityMonitoringPort,
} from "../../../../packages/security-domain/src/ports";
import { type JobLogger, logRun, logToStandardError } from "./job-log";

/** The wait after a failure, when the caller gives none: the reconcile interval default of research R-15, 30 seconds. */
export const DEFAULT_BACK_OFF_MILLISECONDS = 30_000;

export interface DispatchDependencies {
  outbox: SecurityEventOutbox;
  port: SecurityMonitoringPort;
  clock: Clock;
  /** How long a failed batch waits, at least; the tool's own Retry-After wins when it is longer. Must be above zero. */
  backOffMilliseconds?: number;
  /** For the run team: told when a batch is held. Receives text with no event content. */
  reportToRunTeam?: (message: string) => void;
  /** Told once for each run, with counts only (job-log.ts). */
  log?: JobLogger;
}

export interface DispatchSummary {
  delivered: number;
  waiting: number;
  held: number;
}

/** A failure that sending again cannot fix: a person must act, so the batch is held and the run team told. */
const HOLD_CATEGORIES: readonly ErrorCategory[] = ["unauthorised", "forbidden", "not_found", "conflict", "bad_data"];
const ALL_CATEGORIES: readonly ErrorCategory[] = [...HOLD_CATEGORIES, "throttled", "unavailable", "timeout", "duplicate"];

function writeToStandardError(message: string): void {
  process.stderr.write(`${message}\n`);
}

/** The shared category a connector reported, or `unavailable` for anything else, which is tried again later. */
function categoryOf(thrown: unknown): { category: ErrorCategory; retryAfterMilliseconds?: number } {
  const { category, retryAfterMilliseconds } = (thrown ?? {}) as { category?: unknown; retryAfterMilliseconds?: unknown };
  return {
    category: ALL_CATEGORIES.find((known) => known === category) ?? "unavailable",
    retryAfterMilliseconds: typeof retryAfterMilliseconds === "number" ? retryAfterMilliseconds : undefined,
  };
}

/** Sends every batch that is due, one call each, and returns what happened. Safe to run again at once. Logs the run when `log` is given. */
export function dispatchSecurityEvents(dependencies: DispatchDependencies): Promise<DispatchSummary> {
  return logRun(dependencies.log, "dispatch-security-events", "dispatch", () => sendDueBatches(dependencies), (summary) => ({
    outcome: summary.held > 0 ? "held" : summary.waiting > 0 ? "waiting" : "ok",
    counts: { ...summary },
  }));
}

async function sendDueBatches(dependencies: DispatchDependencies): Promise<DispatchSummary> {
  const { outbox, port, clock } = dependencies;
  const backOffMilliseconds = dependencies.backOffMilliseconds ?? DEFAULT_BACK_OFF_MILLISECONDS;
  const reportToRunTeam = dependencies.reportToRunTeam ?? writeToStandardError;
  // A failed batch must move out of the due list, or this loop would never end.
  if (backOffMilliseconds <= 0) throw new Error("The dispatch back-off must be above zero");

  const summary: DispatchSummary = { delivered: 0, waiting: 0, held: 0 };
  for (let batch = await listDueBatch(outbox, clock); batch.length > 0; batch = await listDueBatch(outbox, clock)) {
    try {
      await port.sendEvents(batch.map((entry) => entry.event), idempotencyKeyForBatch(batch.map((entry) => entry.eventKey)));
      await markDelivered(outbox, batch);
      summary.delivered += batch.length;
    } catch (thrown) {
      const failure = categoryOf(thrown);
      if (failure.category === "duplicate") {
        // The tool already had this batch: it counts as delivered, once.
        await markDelivered(outbox, batch);
        summary.delivered += batch.length;
      } else if (HOLD_CATEGORIES.includes(failure.category)) {
        await holdEntries(outbox, batch, failure.category);
        summary.held += batch.length;
        reportToRunTeam(`dispatch-security-events: held ${batch.length} events (${failure.category}); a person releases them once the cause is fixed`);
      } else {
        for (const entry of batch) await scheduleRetry(outbox, clock, entry, failure, backOffMilliseconds);
        summary.waiting += batch.length;
      }
    }
  }
  return summary;
}

/** Runs the job on the reconcile interval, never twice at once. `stop()` ends it. */
export function startDispatchSecurityEvents(
  dependencies: DispatchDependencies,
  reconcileIntervalSeconds: number,
): { stop(): void } {
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    dispatchSecurityEvents({ log: logToStandardError, ...dependencies })
      .catch(() => (dependencies.reportToRunTeam ?? writeToStandardError)("dispatch-security-events: a run failed; the events stay in the outbox"))
      .finally(() => {
        running = false;
      });
  }, reconcileIntervalSeconds * 1000);
  return { stop: () => clearInterval(timer) };
}
