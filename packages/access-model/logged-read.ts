// Which replies are logged (AM-11, research R-04; FR-016, NFR-PRV-04, NFR-SEC-L03). Pure.
// A reply is logged once per request when it holds a restricted record, a record in a ring-fenced scope, or an
// opened opinion field. The entry carries those records' ids, their count and the opinion field names, never a value.
import type { RecordFacts } from "./decide-action";
import type { AccessSettings } from "./settings";
import type { UserAccess } from "./user-access";
import type { Receipt, Scope, TeamScope } from "./vocabulary";

/** One returned record, after masking: its id, its facts and the opinion fields the user was shown. */
export interface ReturnedRow {
  id: string;
  facts: RecordFacts;
  openedOpinionFields: string[];
}

export type LoggedRead =
  | { logged: false; recordIds: []; count: 0; fieldNames: [] }
  | { logged: true; recordIds: string[]; count: number; fieldNames: string[]; receipt: Receipt };

/**
 * `user` is part of the port's signature (contracts/access-model-port.md section 1). The decision needs only the
 * rows, because they are already masked for that user, so it is not read here.
 */
export function loggedReadOf(_user: UserAccess, rows: readonly ReturnedRow[], settings: AccessSettings): LoggedRead {
  const fenced = settings["access.ringFencedScopes"];
  const restricted = rows.filter((row) => row.facts.sensitivity === "restricted");
  const inFencedScope = rows.filter((row) => isRingFenced(row.facts.scope, fenced));
  const withOpinion = rows.filter((row) => row.openedOpinionFields.length > 0);

  const recordIds = rows.filter((row) => restricted.includes(row) || inFencedScope.includes(row) || withOpinion.includes(row))
    .map((row) => row.id);
  if (recordIds.length === 0) return { logged: false, recordIds: [], count: 0, fieldNames: [] };

  const fieldNames: string[] = [];
  for (const row of withOpinion) for (const field of row.openedOpinionFields) if (!fieldNames.includes(field)) fieldNames.push(field);
  // One entry has one receipt: the most specific reason it is logged, in the order of AM-11.
  const receipt: Receipt = restricted.length > 0 ? "sensitivity" : inFencedScope.length > 0 ? "scope" : "field";
  return { logged: true, recordIds, count: recordIds.length, fieldNames, receipt };
}

/** A composite scope is ring-fenced when either of its team scopes is (CHK013). Hub-wide never is. */
export function isRingFenced(scope: Scope | undefined, fenced: readonly TeamScope[]): boolean {
  if (scope === undefined || scope === "hub-wide") return false;
  if (scope === "network-and-retail-facing") return fenced.includes("network") || fenced.includes("retail-facing");
  return fenced.includes(scope);
}
