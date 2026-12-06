// A user's effective access for one request (data-model section 6; FR-001, FR-002, FR-010, FR-028, FR-032,
// NFR-SEC-A04). Worked out from the token's `groups` claim and the access settings only, never stored, never cached.
// Pure: reads nothing but its arguments.
import { opinionFieldsOfCanonicalModel, type HubGroupRole, type SettingsRead } from "./settings";
import { higherOf, type RoleId, type Sensitivity, type TeamScope } from "./vocabulary";

/** What one user may do in this request (port section 1). */
export interface UserAccess {
  hubUserId: string;
  roles: RoleId[];
  scopes: TeamScope[];
  /** Per team scope, the highest level the user's groups clear them for; absent when none. */
  clearance: Partial<Record<TeamScope, Sensitivity>>;
  holdsColumnProfile: boolean;
  /** The highest per-scope clearance; `general` for anyone with none (DEC-F006-19). */
  hubWideClearance: Sensitivity;
  /** Fields returned as null to this user, as `table.field`. */
  hiddenFields: string[];
  /**
   * Set only by F-009's support step when F-008's check answers that an approved elevation is active for this
   * request (CR-F009-04). It switches on the `while-elevated` grants; `accessOf` never sets it.
   */
  elevatedForSupport?: true;
}

const LOWEST_LEVEL: Sensitivity = "general";

/**
 * The roles the token's groups give: the union of the roles of every mapped group in the token, each once.
 * A group mapped to no role, or not mapped at all, adds none. F-010's `rolesHeldBy` (services/bff/src/auth/hub-roles.ts,
 * kept as the base at the merge) does the same for the profile's mapping; the package may not import services/
 * (DEC-F006-18), so each keeps its own.
 */
export function rolesOfGroups(tokenGroups: readonly string[], hubGroupRoles: readonly HubGroupRole[]): RoleId[] {
  const roles: RoleId[] = [];
  for (const entry of hubGroupRoles) {
    if (!tokenGroups.includes(entry.groupId)) continue;
    for (const role of entry.roles) if (!roles.includes(role)) roles.push(role);
  }
  return roles;
}

/** AM-01 and AM-10: the access of someone with no usable role. Every opinion field is hidden. */
function noAccess(hubUserId: string): UserAccess {
  return {
    hubUserId, roles: [], scopes: [], clearance: {}, holdsColumnProfile: false,
    hubWideClearance: LOWEST_LEVEL, hiddenFields: opinionFieldsOfCanonicalModel(),
  };
}

/**
 * The user's access from the token's groups (`undefined` when the token has no `groups` claim) and the settings read.
 * Unusable settings give no access at all (AM-10); so does a token with no groups claim (AM-01).
 */
export function accessOf(tokenGroups: readonly string[] | undefined, read: SettingsRead, hubUserId: string): UserAccess {
  if (read.kind !== "complete" || tokenGroups === undefined) return noAccess(hubUserId);
  const { settings } = read;

  const roles = rolesOfGroups(tokenGroups, settings["identity.hubGroupRoles"]);
  const scopes: TeamScope[] = [];
  for (const entry of settings["identity.hubGroupScopes"]) {
    if (tokenGroups.includes(entry.groupId) && !scopes.includes(entry.scope)) scopes.push(entry.scope);
  }

  const clearance: Partial<Record<TeamScope, Sensitivity>> = {};
  for (const entry of settings["identity.hubGroupClearances"]) {
    if (!tokenGroups.includes(entry.groupId)) continue;
    const held = clearance[entry.scope];
    clearance[entry.scope] = held === undefined ? entry.level : higherOf(held, entry.level);
  }

  const holdsColumnProfile = roles.some((role) => settings["access.columnProfileRoles"].includes(role));
  return {
    hubUserId,
    roles,
    scopes,
    clearance,
    holdsColumnProfile,
    hubWideClearance: Object.values(clearance).reduce<Sensitivity>(higherOf, LOWEST_LEVEL),
    hiddenFields: holdsColumnProfile ? [] : [...settings["access.hiddenFields"]],
  };
}
