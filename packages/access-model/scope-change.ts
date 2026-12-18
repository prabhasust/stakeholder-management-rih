// The scope-and-sensitivity change decision (AM-07; FR-013, FR-014, BRU-11). Pure.
// Only an S&E lead may move a record, and only between scopes they hold, at levels they are cleared to in them.
// A record with a parent, or a link, takes its scope from another record, so it is never moved on its own.
import { isBlockedByOpenVersion, isOutsideAudience, refusal, type Decision, type RecordFacts } from "./decide-action";
import type { UserAccess } from "./user-access";
import { canSee } from "./visibility";
import type { Sensitivity, TeamScope } from "./vocabulary";

/** Where the S&E lead asks to move the record. Only a team scope can be a target (CHK019). */
export interface ScopeChangeTarget {
  scope: TeamScope;
  sensitivity: Sensitivity;
}

/** A refusal, an allowance, or bad data: the request names a record whose scope is not its own to change. */
export type ScopeChangeDecision = Decision | { allowed: false; reason: "bad_data"; field: "scope" };

const TEAM_SCOPES: readonly string[] = ["network", "retail-facing"];

export function decideScopeChange(user: UserAccess, record: RecordFacts, target: ScopeChangeTarget): ScopeChangeDecision {
  if (user.roles.length === 0) return refusal("no_role");
  // Holding the current scope and the old level is the same test as seeing the record, so a record the lead cannot
  // see is refused exactly as a missing one is (receipt scope, AM-04).
  if (!canSee(user, record.scope, record.sensitivity)) return refusal("out_of_scope");
  // F-022 CR-F022-01 D: a never-approved position outside the user's audience is as missing as one out of scope.
  if (isOutsideAudience(user, record)) return refusal("out_of_scope");
  if (!user.roles.includes("se_lead")) return refusal("scope_change_refused");
  // F-022 CR-F022-01 E: after the role right, a move is blocked while a version the lead cannot see is open (FR-033).
  if (isBlockedByOpenVersion("edit", record)) return refusal("change_in_progress");
  if (record.hasParent || record.isLink) return { allowed: false, reason: "bad_data", field: "scope" };
  // The type allows only team scopes, but the target comes from a request body, so it is checked again here.
  if (!TEAM_SCOPES.includes(target.scope) || !user.scopes.includes(target.scope)) return refusal("scope_change_refused");
  if (!canSee(user, target.scope, target.sensitivity)) {
    return { allowed: false, reason: "scope_change_refused", receipt: "sensitivity" };
  }
  return { allowed: true, receipt: "action" };
}
