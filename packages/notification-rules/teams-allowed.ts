// "Teams allowed": the one decision on whether Teams may be told about a record (FR-010, FR-043, ADR-F032-03).
// Restricted records and records in a ring-fenced scope get an in-hub entry only. It fails closed: an unreadable
// ring-fenced setting, or a sensitivity this code does not know, gives "no".
export type TeamsAllowed = "yes" | "no";

export interface RecordClass {
  scope: string;
  sensitivity: string;
}

/** Sensitivities that may be told to Teams. `restricted` is deliberately absent, and so is anything unknown. */
const TEAMS_SENSITIVITIES = ["general", "sensitive"];

/**
 * @param ringFencedScopes the `notification.ringFencedScopes` setting, or null when it could not be read
 */
export function teamsAllowedFor(record: RecordClass, ringFencedScopes: readonly string[] | null): TeamsAllowed {
  if (ringFencedScopes === null) return "no";
  if (!TEAMS_SENSITIVITIES.includes(record.sensitivity)) return "no";
  return ringFencedScopes.includes(record.scope) ? "no" : "yes";
}
