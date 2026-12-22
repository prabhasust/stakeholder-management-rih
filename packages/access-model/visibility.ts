// Who may see a record, and the scope a link takes (data-model section 6, AM-04, AM-06; FR-008, FR-009, FR-014).
// The same rule as F-005's RS-09: the clearance test applies to every scope, hub-wide included. F-018 adds the
// owner-only rule for tables whose canonical schema names an owner column. Nothing is read but the canonical schemas.
import { loadTableSchema } from "../canonical-model/schemas";
import { ALL_TABLE_NAMES } from "../canonical-model/types";
import type { UserAccess } from "./user-access";
import { higherOf, isAtLeast, SENSITIVITY_LEVELS, type Scope, type Sensitivity } from "./vocabulary";

// The owner field of each owner-only table, by the store's table name. Read once: the schemas do not change.
let ownerFields: Map<string, string> | undefined;

/** F-018 CR-F018-02 A: the field naming a row's owner, or nothing for a table that is not owner-only. */
export function ownerFieldOf(storeTable: string): string | undefined {
  ownerFields ??= new Map(ALL_TABLE_NAMES.map(loadTableSchema)
    .flatMap((schema) => (schema["x-owner-column"] ? [[schema["x-table"], schema["x-owner-column"]] as const] : [])));
  return ownerFields.get(storeTable);
}

// The party fields of each party-only table (F-035), read once like the owner fields.
let partyFields: Map<string, string[]> | undefined;

/** F-035 CR-F035-02 A: the fields naming every user a row belongs to, or nothing for a table that is not party-only. */
export function partyColumnsOf(storeTable: string): readonly string[] | undefined {
  partyFields ??= new Map(ALL_TABLE_NAMES.map(loadTableSchema)
    .flatMap((schema) => (schema["x-party-columns"] ? [[schema["x-table"], schema["x-party-columns"]] as const] : [])));
  return partyFields.get(storeTable);
}

/**
 * F-018 FR-041, F-035 CR-F035-02 A: a row of an owner-only or party-only table that does not belong to this user. A row
 * with no owner, or naming no party, belongs to nobody, so it counts as another's (fail closed). The rule only narrows:
 * the user is still judged by role, scope and level.
 */
export function isAnotherUsersRow(user: UserAccess, record: { table: string; owner?: string; parties?: readonly string[] }): boolean {
  if (ownerFieldOf(record.table) !== undefined) return record.owner !== user.hubUserId;
  if (partyColumnsOf(record.table) !== undefined) return record.parties?.includes(user.hubUserId) !== true;
  return false;
}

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

const KNOWN_SCOPES: readonly string[] = ["network", "retail-facing", "hub-wide", "network-and-retail-facing"];
const TEAM_SCOPES: readonly string[] = ["network", "retail-facing"];

/**
 * F-030 CR-F030-03 (N1; research R-07): the source is no more restricted than the target when every user who may see the
 * target may also see the source, by `canSee`. That holds exactly when the source's level is no higher than the target's,
 * and the scopes are the same, or the target is the joint scope and the source is one of its two team scopes. Every other
 * pair fails, a hub-wide source under a team scope included, because hub-wide clearance is separate. An unknown or missing
 * scope or level fails (fail closed).
 */
export function isNoMoreRestricted(
  source: { scope?: string; sensitivity?: string },
  target: { scope?: string; sensitivity?: string },
): boolean {
  const sourceLevel = SENSITIVITY_LEVELS.findIndex((level) => level === source.sensitivity);
  const targetLevel = SENSITIVITY_LEVELS.findIndex((level) => level === target.sensitivity);
  if (sourceLevel < 0 || targetLevel < 0) return false;
  if (source.scope === undefined || target.scope === undefined) return false;
  if (!KNOWN_SCOPES.includes(source.scope) || !KNOWN_SCOPES.includes(target.scope)) return false;
  const scopeAllows = source.scope === target.scope || (target.scope === "network-and-retail-facing" && TEAM_SCOPES.includes(source.scope));
  return scopeAllows && sourceLevel <= targetLevel;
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
