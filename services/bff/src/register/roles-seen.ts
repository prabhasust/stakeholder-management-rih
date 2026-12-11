// F-014 (FR-016, DEC-F014-07, FR-026; decision D2): Roles seen on a person page. A person has no role field: the roles
// they have played are worked out, when the page is shown, from their links to confirmed interactions the user may
// open. Each role shows how many links carry it, the latest link date, and whether the role is retired (a retired role
// still shows, marked so). Two links with the same role on one interaction count twice (DEC-F014-07).
import { contactLinksOf, type InteractionRow, type LinkRow } from "./linked-records";

/** A role row as read from the role list. */
export interface RoleRow {
  id: string;
  name: string | null;
  active: boolean;
}

/** One role a person has been seen in (contract RoleSeen). */
export interface RoleSeen {
  roleId: string;
  roleName: string;
  retired: boolean;
  count: number;
  lastDate: string;
}

/**
 * The people whose Roles seen, as the user sees it, holds this role (the list's `roleSeen` filter, FR-017): the same
 * links count as for Roles seen on the page, so a person is listed under a role exactly when their page shows it.
 */
export function peopleSeenInRole(links: readonly LinkRow[], interactions: readonly InteractionRow[], roleId: string): string[] {
  return [...new Set(contactLinksOf(links, interactions).filter((link) => link.role === roleId).map((link) => link.person))];
}

/** Roles seen, by role id: from the links that count as contact, named from the role list. */
export function rolesSeenOf(
  links: readonly LinkRow[], interactions: readonly InteractionRow[], roles: ReadonlyMap<string, RoleRow>,
): RoleSeen[] {
  const byRole = new Map<string, LinkRow[]>();
  for (const link of contactLinksOf(links, interactions)) {
    if (link.role === null) continue;
    byRole.set(link.role, [...(byRole.get(link.role) ?? []), link]);
  }
  return [...byRole.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([roleId, roleLinks]) => {
      const role = roles.get(roleId);
      const dates = roleLinks.map((link) => link.linkDate).filter((date): date is string => date !== null).sort();
      return {
        roleId,
        // A role the user may not read keeps its id and shows no name (the role list is readable by every role holder).
        roleName: role?.name ?? "",
        retired: role?.active === false,
        count: roleLinks.length,
        lastDate: dates.at(-1) ?? "",
      };
    });
}

/** The most retired roles one page reports (contract CardPage.retiredRolesSeen). */
export const MAX_RETIRED_ROLES_SEEN = 100;

/** A retired role as the register's filter is offered it (contract ReferenceValueRef). */
export interface RetiredRoleSeen {
  id: string;
  name: string;
  retired: true;
}

/**
 * F-034 CR-13 (D-13 item 2): the retired roles seen on these links, so the register's "role seen" filter can offer a role that
 * is no longer in use without anyone asking the role list for retired values. The same links count as for Roles seen on a
 * page (`contactLinksOf`), so a role is offered only when a link the user may open carries it. By name, then id.
 */
export function retiredRolesSeenOf(
  links: readonly LinkRow[], interactions: readonly InteractionRow[], roles: ReadonlyMap<string, RoleRow>,
): RetiredRoleSeen[] {
  const seen = new Set<string>();
  for (const link of contactLinksOf(links, interactions)) if (link.role !== null) seen.add(link.role);
  return [...seen]
    .map((id) => roles.get(id))
    .filter((role): role is RoleRow => role !== undefined && role.active === false)
    .map((role) => ({ id: role.id, name: role.name ?? "", retired: true as const }))
    .sort((first, second) => first.name.localeCompare(second.name) || first.id.localeCompare(second.id))
    .slice(0, MAX_RETIRED_ROLES_SEEN);
}
