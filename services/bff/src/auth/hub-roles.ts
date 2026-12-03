// The roles a user holds (F-010 FR-004, FR-005). A role comes only from a hub group, through the profile's
// `identity.hubGroupRoles` setting, so a change of role is a change of setting, never of code (NFR-ARC-10).
// F-006 takes this over and adds scopes and clearance beside it (DG-02).
import { HUB_ROLE_IDS, type HubRoleId } from "../../../../packages/navigation-catalogue";
import type { HubGroupRolesEntry } from "../config/environment-profile";

/**
 * The union of the roles of the groups the user holds, in the fixed role order (engager first, support_admin last).
 * A group that is not in the mapping gives nothing. The order of `hubGroups` never changes the answer.
 */
export function rolesHeldBy(hubGroups: readonly string[], hubGroupRoles: readonly HubGroupRolesEntry[]): HubRoleId[] {
  const held = new Set<HubRoleId>();
  for (const entry of hubGroupRoles) {
    if (hubGroups.includes(entry.groupId)) entry.roles.forEach((role) => held.add(role));
  }
  return HUB_ROLE_IDS.filter((role) => held.has(role));
}
