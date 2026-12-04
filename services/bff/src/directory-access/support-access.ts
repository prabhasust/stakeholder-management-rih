// Support access (FR-026, FR-028; port §6). A UST support administrator sees business items only while an approved
// elevation is active, and only what it opens. The hour-based membership rule does not apply to them: the hub asks
// F-008's active-elevation check on every request, so access starts and ends with the elevation (Story 6).
// Fail closed: a check that cannot answer refuses, never grants.
import type { RoleId, Sensitivity } from "../../../../packages/access-model";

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
