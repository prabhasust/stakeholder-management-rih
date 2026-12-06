// The impact preview of a proposed settings change (research R-12, DEC-F006-12; FR-012). Pure.
// It returns four totals and nothing else: no breakdown by scope or level, no identifier (threat model S-27, L-05).
//
// **Proposal** (the plan names the totals but not how they are counted; reviewer to confirm):
// - A user gains access when the proposed settings give them a role or a (scope, level) they could not see before;
//   loses access in the opposite case. One user can count in both totals.
// - A (scope, level) cell of records becomes visible when the proposed settings open it through a group path it
//   did not have (a role group, plus the scope and clearance groups that cell needs), and hidden when a path closes.
//   A path is what a user holding those groups would see, so this needs no user list and is the same in production.
import type { AccessSettings } from "./settings";
import { accessOf, type UserAccess } from "./user-access";
import { canSee } from "./visibility";
import { isAtLeast, SENSITIVITY_LEVELS, type Scope, type Sensitivity, type TeamScope } from "./vocabulary";

export interface ImpactTotals {
  /** Null when there is no user list (production: the user count is not built yet). */
  usersGainingAccess: number | null;
  usersLosingAccess: number | null;
  recordsBecomingVisible: number;
  recordsBecomingHidden: number;
}

export interface RecordCountCell {
  scope: Scope;
  sensitivity: Sensitivity;
  count: number;
}

const ALL_SCOPES: readonly Scope[] = ["network", "retail-facing", "hub-wide", "network-and-retail-facing"];

export function previewSettingsImpact(
  current: AccessSettings,
  proposed: AccessSettings,
  users: readonly { groupIds: string[] }[] | null,
  recordCounts: readonly RecordCountCell[],
): ImpactTotals {
  let recordsBecomingVisible = 0;
  let recordsBecomingHidden = 0;
  for (const cell of recordCounts) {
    const before = pathsOf(current, cell.scope, cell.sensitivity);
    const after = pathsOf(proposed, cell.scope, cell.sensitivity);
    if (after.some((path) => !before.includes(path))) recordsBecomingVisible += cell.count;
    if (before.some((path) => !after.includes(path))) recordsBecomingHidden += cell.count;
  }
  if (users === null) return { usersGainingAccess: null, usersLosingAccess: null, recordsBecomingVisible, recordsBecomingHidden };

  let usersGainingAccess = 0;
  let usersLosingAccess = 0;
  for (const user of users) {
    const before = reachOf(accessOf(user.groupIds, { kind: "complete", settings: current }, ""));
    const after = reachOf(accessOf(user.groupIds, { kind: "complete", settings: proposed }, ""));
    if (after.some((item) => !before.includes(item))) usersGainingAccess += 1;
    if (before.some((item) => !after.includes(item))) usersLosingAccess += 1;
  }
  return { usersGainingAccess, usersLosingAccess, recordsBecomingVisible, recordsBecomingHidden };
}

/** Everything a user reaches, as text: each role, and each (scope, level) cell they can see. */
function reachOf(access: UserAccess): string[] {
  const cells = ALL_SCOPES.flatMap((scope) => SENSITIVITY_LEVELS
    .filter((level) => canSee(access, scope, level))
    .map((level) => `cell:${scope}:${level}`));
  return [...access.roles.map((role) => `role:${role}`), ...cells];
}

/** Every group path that opens a cell: a group with a role, joined to the groups the cell's scope and level need. */
function pathsOf(settings: AccessSettings, scope: Scope, level: Sensitivity): string[] {
  const roleGroups = settings["identity.hubGroupRoles"].filter((entry) => entry.roles.length > 0).map((entry) => entry.groupId);
  let needs: string[];
  if (scope === "hub-wide") {
    // Hub-wide needs only a clearance at the level in some scope (DEC-F006-19).
    needs = settings["identity.hubGroupClearances"].filter((entry) => isAtLeast(entry.level, level)).map((entry) => entry.groupId);
  } else if (scope === "network-and-retail-facing") {
    needs = combine(teamPaths(settings, "network", level), teamPaths(settings, "retail-facing", level));
  } else {
    needs = teamPaths(settings, scope, level);
  }
  return combine(roleGroups, needs);
}

/** The pairs of a scope group and a clearance group that open one team scope at a level. */
function teamPaths(settings: AccessSettings, scope: TeamScope, level: Sensitivity): string[] {
  const scopeGroups = settings["identity.hubGroupScopes"].filter((entry) => entry.scope === scope).map((entry) => entry.groupId);
  const clearanceGroups = settings["identity.hubGroupClearances"]
    .filter((entry) => entry.scope === scope && isAtLeast(entry.level, level)).map((entry) => entry.groupId);
  return combine(scopeGroups, clearanceGroups);
}

function combine(first: readonly string[], second: readonly string[]): string[] {
  return first.flatMap((left) => second.map((right) => `${left}|${right}`));
}
