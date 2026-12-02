// The standard-output adapter for the sign-in log (FR-011, NFR-SEC-L01). Each line is built from an allow-list of
// fields, so even an entry with extra properties (from a later change, or a cast) writes only the fields below.
import type { AuthLog, AuthLogEntry } from "./auth-log";

/** One JSON line with exactly the allowed fields, in a fixed order. */
export function toLogLine(entry: AuthLogEntry): string {
  return JSON.stringify({
    eventType: entry.eventType,
    outcome: entry.outcome,
    ...(entry.reason === undefined ? {} : { reason: entry.reason }),
    requestId: entry.requestId,
    ...(entry.objectId === undefined ? {} : { objectId: entry.objectId }),
    mode: entry.mode,
  });
}

export class StdoutAuthLog implements AuthLog {
  /** `write` is replaced in tests that read the lines. */
  public constructor(private readonly write_: (line: string) => void = (line) => { process.stdout.write(`${line}\n`); }) {}

  public write(entry: AuthLogEntry): void {
    this.write_(toLogLine(entry));
  }
}
