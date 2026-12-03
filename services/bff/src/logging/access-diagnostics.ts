// The payload-free access diagnostics (F-006 FR-017, NFR-SEC-L01, BE-20). Each is one JSON line on the BFF's log
// output holding a fixed category and the request id, and nothing else: no field value, no record id list, no token.
// They tell an operator that something in the access path went wrong; the access log holds the facts.

/** The five categories the plan names, and no others. */
export const ACCESS_DIAGNOSTIC_CATEGORIES = [
  "access.mismatch", // the store returned a row the hub's own rule refuses; the row was dropped
  "log_unavailable", // an access log entry could not be written
  "queue_full", // the bounded queue for late log writes is full
  "event_send_failed", // the security event outbox could not be reached
  "settings_unusable", // the access settings are missing or invalid, so access fails closed
] as const;

export type AccessDiagnosticCategory = typeof ACCESS_DIAGNOSTIC_CATEGORIES[number];

// The same shape as a request id the hub accepts; anything else is written as `invalid`, so no free text gets in.
const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;

/** One diagnostic line. Throws for a category outside the five, so a value can never be used as a category. */
export function accessDiagnosticLine(category: AccessDiagnosticCategory, requestId: string): string {
  if (!(ACCESS_DIAGNOSTIC_CATEGORIES as readonly string[]).includes(category)) {
    throw new Error("Unknown access diagnostic category");
  }
  return JSON.stringify({ diagnostic: category, requestId: PLAIN_IDENTIFIER.test(requestId) ? requestId : "invalid" });
}

export interface AccessDiagnostics {
  /** Takes the category and the request id only; there is no parameter for anything else. */
  record(category: AccessDiagnosticCategory, requestId: string): void;
}

/** `writeLine` defaults to standard output, as the sign-in log does; tests pass their own. */
export function createAccessDiagnostics(writeLine: (line: string) => void = (line) => { process.stdout.write(`${line}\n`); }): AccessDiagnostics {
  return {
    record(category, requestId) {
      writeLine(accessDiagnosticLine(category, requestId));
    },
  };
}
