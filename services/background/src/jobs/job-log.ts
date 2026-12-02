// One payload-free record for each run of a job (FR-023, NFR-INT-03). It names the job, what it did, how it went
// and how long it took, with counts and nothing else: no event, no reason, no person, no key. Connector calls are
// recorded separately by each connector (`diagnostics()`); this is the record of the job around them.
import { randomUUID } from "node:crypto";

export interface JobLogRecord {
  job: "reconcile-elevations" | "dispatch-security-events" | "forward-audit-events";
  operation: string;
  outcome: "ok" | "partial" | "waiting" | "held";
  durationMilliseconds: number;
  /** Jobs do not retry inside a run: a failed item is tried again by the next run. */
  retryCount: number;
  /** Follows this run through the logs. */
  correlationIdentifier: string;
  /** Numbers only, so no content can be carried. */
  counts: Record<string, number>;
}

export type JobLogger = (record: JobLogRecord) => void;

export function logToStandardError(record: JobLogRecord): void {
  process.stderr.write(`${JSON.stringify(record)}\n`);
}

/** Times a run, then records it. The record is written even when the run throws. */
export async function logRun<Result extends object>(
  logger: JobLogger | undefined,
  job: JobLogRecord["job"],
  operation: string,
  run: () => Promise<Result>,
  describe: (result: Result) => { outcome: JobLogRecord["outcome"]; counts: Record<string, number> },
): Promise<Result> {
  const startedAt = Date.now();
  const correlationIdentifier = randomUUID();
  try {
    const result = await run();
    logger?.({ job, operation, ...describe(result), durationMilliseconds: Date.now() - startedAt, retryCount: 0, correlationIdentifier });
    return result;
  } catch (thrown) {
    logger?.({ job, operation, outcome: "partial", counts: {}, durationMilliseconds: Date.now() - startedAt, retryCount: 0, correlationIdentifier });
    throw thrown;
  }
}
