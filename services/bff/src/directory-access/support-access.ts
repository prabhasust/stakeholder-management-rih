// Support access (FR-026, FR-028; port §6). A UST support administrator sees business items only while an approved
// elevation is active, and only what it opens. The hour-based membership rule does not apply to them: the hub asks
// F-008's active-elevation check on every request, so access starts and ends with the elevation (Story 6).
// Fail closed: a check that cannot answer refuses, never grants.
import type { RoleId, Sensitivity, TeamScope, UserAccess } from "../../../../packages/access-model";
import type { HubClock } from "./membership-record";

export type SupportAccess =
  /** The caller holds no support_admin role: F-006's decision applies unchanged. */
  | { kind: "not_support_admin" }
  /** The elevation's scopes and levels replace the caller's own for this request. */
  | { kind: "elevated"; scopes: readonly string[]; clearance: readonly Sensitivity[] }
  | { kind: "refused"; reason: "elevation_not_active" | "elevation_check_failed" };

/** F-008's `hasActiveElevation`, bound to its store: is this person elevated at this time, and what does it open? */
export type ActiveElevationCheck = (
  directoryId: string, at: Date,
) => Promise<{ active: boolean; scopes: string[]; levels: Sensitivity[] }>;

const SUPPORT_ROLE: RoleId = "support_admin";

/** Asks the check once, for a caller holding support_admin, at the request's time. */
export async function supportAccessFor(
  roles: readonly RoleId[], directoryObjectId: string, now: Date, check: ActiveElevationCheck,
): Promise<SupportAccess> {
  if (!roles.includes(SUPPORT_ROLE)) return { kind: "not_support_admin" };
  let answer: Awaited<ReturnType<ActiveElevationCheck>>;
  try {
    answer = await check(directoryObjectId, now);
  } catch {
    return { kind: "refused", reason: "elevation_check_failed" };
  }
  if (!answer.active) return { kind: "refused", reason: "elevation_not_active" };
  return { kind: "elevated", scopes: [...answer.scopes], clearance: [...answer.levels] };
}

/** The support step a records path or the documents gateway takes (T055): the check and the hub clock it is asked on. */
export interface SupportAccessDependency {
  check: ActiveElevationCheck;
  clock: HubClock;
}

const LEVEL_ORDER: readonly Sensitivity[] = ["general", "sensitive", "restricted"];

/**
 * The user's access for this request after the support step (FR-026, FR-028). Not a support administrator, or no
 * check given: unchanged (F-006's decision). Elevated: the elevation's scopes and levels replace the user's own.
 * Refused: no role at all, so every records and documents step refuses "not allowed" before the store is asked.
 */
export async function applySupportAccess(
  user: UserAccess, directoryObjectId: string, dependency: SupportAccessDependency | undefined,
): Promise<UserAccess> {
  if (dependency === undefined) return user;
  const support = await supportAccessFor(user.roles, directoryObjectId, dependency.clock.now(), dependency.check);
  if (support.kind === "not_support_admin") return user;
  if (support.kind === "refused") return { ...user, roles: [], scopes: [], clearance: {}, hubWideClearance: "general" };
  const highest = [...LEVEL_ORDER].reverse().find((level) => support.clearance.includes(level)) ?? "general";
  const scopes = support.scopes as TeamScope[];
  // The mark switches on F-006's view-only grant for this request (CR-F009-04). Only support_admin is kept, as in the
  // refused branch: a hub role the person also holds (say a data steward's edit and export) must not apply inside
  // the elevation's scopes (FR-026), so export, change and delete stay refused.
  return {
    ...user, roles: [SUPPORT_ROLE], scopes,
    clearance: Object.fromEntries(scopes.map((scope) => [scope, highest])), hubWideClearance: highest,
    elevatedForSupport: true,
  };
}
