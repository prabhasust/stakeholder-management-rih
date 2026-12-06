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
