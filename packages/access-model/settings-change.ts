// The access settings change decision (AM-08, AM-09, AM-16; FR-012, FR-028, FR-031). Pure.
// Normal mode: only a hub administrator changes a setting; the settings after the change must be complete, and the
// change must not widen the acting administrator's own access (a second administrator must make such a change).
// Repair mode, for unusable settings only: restore the last valid version of a row, or map the repair group to
// hub_administrator. Nothing else.
import { isDeepStrictEqual } from "node:util";
import { refusal, type Decision } from "./decide-action";
import { checkInteractionTypes, INTERACTION_TYPES_KEY } from "./interaction-types";
import { ACCESS_SETTING_KEYS, checkSettings, type SettingsRead } from "./settings";
import { checkCommitmentReminders, COMMITMENT_REMINDERS_KEY } from "./setting-validators";
import { accessOf, type UserAccess } from "./user-access";
import { isAtLeast, type TeamScope } from "./vocabulary";

/** An allowance, a refusal, or a change whose result would be incomplete, naming the setting key at fault. */
export type SettingsChangeDecision = Decision | { allowed: false; reason: "incomplete"; field: string };

export function decideSettingsChange(
  admin: UserAccess,
  adminTokenGroups: readonly string[],
  current: SettingsRead,
  key: string,
  value: unknown,
  mode: "normal" | "repair",
  lastValidVersions?: Record<string, unknown>,
  repairGroupId?: string,
  interactionTypeCodesInUse: readonly string[] = [],
): SettingsChangeDecision {
  if (mode === "repair") return decideRepair(adminTokenGroups, current, key, value, lastValidVersions, repairGroupId);

  // AM-10: with unusable settings nobody holds a role, so only the repair route is open.
  if (current.kind !== "complete") return refusal("settings_unusable");
  if (admin.roles.length === 0) return refusal("no_role");
  if (!admin.roles.includes("hub_administrator")) return refusal("action_not_allowed");
  // F-016 CR-F016-02 E: the list of interaction types is not an access setting, so it has its own check. It gives no
  // one a role, scope or level, so the self-grant check below has nothing to look at.
  if (key === INTERACTION_TYPES_KEY) {
    return checkInteractionTypes(value, interactionTypeCodesInUse).kind === "complete"
      ? { allowed: true, receipt: "action" } : { allowed: false, reason: "incomplete", field: key };
  }
  // F-021 CR-F021-02 C: likewise the commitment reminder schedule; it grants no access either.
  if (key === COMMITMENT_REMINDERS_KEY) {
    return checkCommitmentReminders(value).kind === "complete"
      ? { allowed: true, receipt: "action" } : { allowed: false, reason: "incomplete", field: key };
  }
  if (!(ACCESS_SETTING_KEYS as readonly string[]).includes(key)) return { allowed: false, reason: "incomplete", field: key };

  const proposed = checkSettings({ ...current.settings, [key]: value });
  if (proposed.kind !== "complete") return { allowed: false, reason: "incomplete", field: proposed.problems[0].key };

  const after = accessOf(adminTokenGroups, proposed, admin.hubUserId);
  const fencesRemoved = current.settings["access.ringFencedScopes"]
    .filter((scope) => !proposed.settings["access.ringFencedScopes"].includes(scope));
  if (grantsMore(admin, after) || widensThroughAnotherRole(admin, after, fencesRemoved)) return refusal("self_grant_refused");
  return { allowed: true, receipt: "action" };
}

/** AM-09 (a): the change gives the administrator's own token a role, scope, clearance or the column profile it lacks. */
function grantsMore(before: UserAccess, after: UserAccess): boolean {
  if (after.roles.some((role) => !before.roles.includes(role))) return true;
  if (after.scopes.some((scope) => !before.scopes.includes(scope))) return true;
  if (after.holdsColumnProfile && !before.holdsColumnProfile) return true;
  return Object.entries(after.clearance).some(([scope, level]) => {
    const held = before.clearance[scope as keyof typeof before.clearance];
    return level !== undefined && (held === undefined || (level !== held && isAtLeast(level, held)));
  });
}

/**
 * AM-09 (b), CHK031: a field un-hidden for the administrator, or a scope they hold that is no longer ring-fenced,
 * widens what they reach through a role other than hub_administrator (that role alone sees no business record).
 */
function widensThroughAnotherRole(before: UserAccess, after: UserAccess, fencesRemoved: readonly TeamScope[]): boolean {
  if (!before.roles.some((role) => role !== "hub_administrator")) return false;
  if (before.hiddenFields.some((field) => !after.hiddenFields.includes(field))) return true;
  return fencesRemoved.some((scope) => before.scopes.includes(scope));
}

function decideRepair(
  adminTokenGroups: readonly string[],
  current: SettingsRead,
  key: string,
  value: unknown,
  lastValidVersions: Record<string, unknown> | undefined,
  repairGroupId: string | undefined,
): SettingsChangeDecision {
  // Repair is for unusable settings, and only for a token that carries the profile's repair group.
  if (current.kind === "complete") return refusal("action_not_allowed");
  if (repairGroupId === undefined || !adminTokenGroups.includes(repairGroupId)) return refusal("action_not_allowed");

  // (1) Restore: the value is the last valid version of this row, and that whole version is still complete
  // (G3 decision 2: a version that maps no group to hub_administrator is refused).
  if (lastValidVersions !== undefined && Object.hasOwn(lastValidVersions, key) && isDeepStrictEqual(value, lastValidVersions[key])) {
    const restored = checkSettings(lastValidVersions);
    return restored.kind === "complete" ? { allowed: true, receipt: "action" }
      : { allowed: false, reason: "incomplete", field: restored.problems[0].key };
  }

  // (2) Map: the row holds the repair group mapped to hub_administrator, and nothing else.
  const repairMapping = [{ groupId: repairGroupId, roles: ["hub_administrator"] }];
  if (key === "identity.hubGroupRoles" && isDeepStrictEqual(value, repairMapping)) return { allowed: true, receipt: "action" };

  return refusal(namesTokenGroup(value, adminTokenGroups) ? "self_grant_refused" : "action_not_allowed");
}

/** Whether a setting value maps any group the token carries: in repair mode such a change grants (AM-16). */
function namesTokenGroup(value: unknown, adminTokenGroups: readonly string[]): boolean {
  return Array.isArray(value) && value.some((entry: unknown) =>
    typeof entry === "object" && entry !== null && "groupId" in entry && adminTokenGroups.includes(String(entry.groupId)));
}
