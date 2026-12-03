// Who may see a record, and the scope a link takes (data-model section 6, AM-04, AM-06; FR-008, FR-009, FR-014).
// The same rule as F-005's RS-09: the clearance test applies to every scope, hub-wide included. Pure.
import type { UserAccess } from "./user-access";
import { higherOf, isAtLeast, type Scope, type Sensitivity } from "./vocabulary";

/**
 * Whether the user may see a record of this scope and level. A record with no scope or no level is visible to
 * nobody (fail closed). A user with no role sees nothing (AM-01).
 */
export function canSee(user: UserAccess, scope: Scope | undefined, sensitivity: Sensitivity | undefined): boolean {
  if (scope === undefined || sensitivity === undefined || user.roles.length === 0) return false;
  if (scope === "hub-wide") return isAtLeast(user.hubWideClearance, sensitivity);
  if (scope === "network-and-retail-facing") {
    return clearedInScope(user, "network", sensitivity) && clearedInScope(user, "retail-facing", sensitivity);
  }
  return clearedInScope(user, scope, sensitivity);
}

/** The user holds this team scope and is cleared, in that scope, to at least this level. */
function clearedInScope(user: UserAccess, scope: "network" | "retail-facing", sensitivity: Sensitivity): boolean {
  const cleared = user.clearance[scope];
  return user.scopes.includes(scope) && cleared !== undefined && isAtLeast(cleared, sensitivity);
}

/**
 * AM-06, F-005's link rule (RS-03, decision Q8): a link between two records takes their shared scope, the team
 * scope when one side is hub-wide, the composite scope when the two team scopes differ, and the more restrictive level.
 */
export function linkScopeOf(
  artefact: { scope: Scope; sensitivity: Sensitivity },
  person: { scope: Scope; sensitivity: Sensitivity },
): { scope: Scope; sensitivity: Sensitivity } {
  return { scope: sharedScope(artefact.scope, person.scope), sensitivity: higherOf(artefact.sensitivity, person.sensitivity) };
}

function sharedScope(first: Scope, second: Scope): Scope {
  if (first === second) return first;
  if (first === "hub-wide") return second;
  if (second === "hub-wide") return first;
  return "network-and-retail-facing";
}
