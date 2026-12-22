// Payload-free mock request logs for FR-008 and CHK030, with the caller's request identifier and the request origin (F-043 FR-012, FR-016).
import { randomUUID } from "node:crypto";

/** Who made the request: the scenario engine's intake, a control operation, or the hub's own call (FR-016). */
export type RequestOrigin = "scenario-engine" | "control" | "hub";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns the id the caller sent in `x-ms-client-request-id`, so one id can be followed
 * across every hop (FR-012). Anything that is not a UUID is replaced, never logged.
 */
export function callerRequestIdentifier(headers: Record<string, string | string[] | undefined>): string {
  const sent = headers["x-ms-client-request-id"];
  const value = Array.isArray(sent) ? sent[0] : sent;
  return value !== undefined && UUID_PATTERN.test(value) ? value : randomUUID();
}

export interface MockRequestLogEntry {
  requestIdentifier: string;
  fieldNames: string[];
  dataClasses: string[];
  outcome: string;
  runId: string;
  origin: RequestOrigin;
  /**
   * F-045 CR-F045-07: the persona of the token that made the call, so a test can list every call one identity made (SC-002).
   * Optional: only the records mock fills it today. It is an identity, never a payload value.
   */
  persona?: string;
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** The caller's x-request-id when it is a UUID v4 (SIM-MCK-12), otherwise a new one. */
export function resolveRequestIdentifier(header: string | string[] | undefined): string {
  return typeof header === "string" && UUID_V4.test(header) ? header : randomUUID();
}

/** Stores metadata only and accepts no payload values. */
export class MockRequestLog {
  private readonly latestEntryLimit = 100;
  private readonly entries: MockRequestLogEntry[] = [];

  public record(entry: MockRequestLogEntry): void {
    this.entries.push(entry);
    if (this.entries.length > this.latestEntryLimit) {
      this.entries.splice(0, this.entries.length - this.latestEntryLimit);
    }
  }

  public read(runId: string): MockRequestLogEntry[] {
    return this.entries
      .filter((entry) => entry.runId === runId)
      .map((entry) => ({ ...entry, fieldNames: [...entry.fieldNames], dataClasses: [...entry.dataClasses] }));
  }

  public destroy(runId: string): void {
    for (let index = this.entries.length - 1; index >= 0; index -= 1) {
      if (this.entries[index].runId === runId) this.entries.splice(index, 1);
    }
  }
}
