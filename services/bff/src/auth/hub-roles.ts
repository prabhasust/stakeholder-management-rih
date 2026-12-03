// The role identifiers a signed-in user's hub groups give (port section 2; FR-001, FR-032; G2 note 2).
// `rolesHeldBy` is the name F-010 expects. The lookup itself lives in packages/access-model, because that package
// may not import services/ (DEC-F006-18); this file only gives it F-010's name.
import { rolesOfGroups, type AccessSettings, type RoleId } from "../../../../packages/access-model";

/** The role identifiers the token's groups give, from setting identity.hubGroupRoles. Empty when none. */
export function rolesHeldBy(tokenGroups: readonly string[], hubGroupRoles: AccessSettings["identity.hubGroupRoles"]): RoleId[] {
  return rolesOfGroups(tokenGroups, hubGroupRoles);
}
