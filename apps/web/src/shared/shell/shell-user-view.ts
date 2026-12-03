// The part of the signed-in user the shell may hold and show: the display name and the role identifiers (F-010 FR-004,
// threat T-04). Everything else in the user (account name, object id, tenant id, group ids) stays out of the shell, so no
// component can show it by mistake.
import type { HubRoleId } from "../../../../../packages/navigation-catalogue";
import type { SignedInUser } from "../signed-in-user";

export interface ShellUserView {
  displayName: string;
  roles: HubRoleId[];
}

export function toShellUserView(user: SignedInUser): ShellUserView {
  return { displayName: user.displayName, roles: [...user.roles] };
}
