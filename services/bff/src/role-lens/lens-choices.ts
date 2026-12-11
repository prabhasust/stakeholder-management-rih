// The roles the role lens offers (F-015 FR-002, FR-003). Each side lists its active roles in their configured order, then
// each retired role that a link the signed-in user may open still holds, then a retired role the user has chosen even if no
// link holds it (so a chosen role that is retired stays chosen). Nothing here counts links: the reply never says how many
// links hold a role, and a role held only by a link the user may not open is not offered (FR-010).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import type { LensRole, RoleLensChoice } from "./lens-input";

/** One role as the lens door gives it (contract RoleChoice). */
export interface RoleChoice {
  id: string;
  name: string;
  retired: boolean;
}

export interface RoleLensChoices {
  internalRoles: RoleChoice[];
  externalRoles: RoleChoice[];
}

/** A role row as read: its side, name, whether it is retired and where it sits in the configured order. */
export interface StoredRole extends LensRole {
  name: string;
  retired: boolean;
  /** Where the role sits in the configured order; null for a role added through role administration, which sets no order. */
  order: number | null;
}

const ROLE_FIELDS = ["name", "side", "active", "order"];

const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

export function storedRoleOf(row: StoredRecord): StoredRole | undefined {
  if (row.side !== "client" && row.side !== "stakeholder") return undefined;
  return { id: row.id, side: row.side, name: textOf(row.name), retired: row.active === false, order: typeof row.order === "number" ? row.order : null };
}

/**
 * Configured order, then name, then id, so two reads of the same roles always list them alike. A role with no order
 * (one the administrator has just added) sits just after the last active role that has one, so it is offered at once.
 */
function byConfiguredOrder(after: number): (first: StoredRole, second: StoredRole) => number {
  const place = (role: StoredRole) => role.order ?? after;
  return (first, second) => place(first) - place(second) || first.name.localeCompare(second.name) || first.id.localeCompare(second.id);
}

/** Every role the signed-in user may read. A failed read fails the whole door call (never a shorter list). */
export async function readRoles(reader: RegisterReader): Promise<StoredRole[]> {
  const read = await reader.listAll("role", { fields: ROLE_FIELDS });
  if (!read.ok) throw new TimelineReadFailure(read.failure);
  return read.value.rows.map(storedRoleOf).filter((role): role is StoredRole => role !== undefined);
}

/** The ids of the given retired roles that at least one link the user may open holds. */
async function retiredRolesHeld(reader: RegisterReader, retiredIds: readonly string[]): Promise<Set<string>> {
  if (retiredIds.length === 0) return new Set();
  const read = await reader.listIn("link", "role", retiredIds, { fields: ["role"] });
  if (!read.ok) throw new TimelineReadFailure(read.failure);
  return new Set(read.value.map((link) => textOf(link.role)));
}

/** Pure part: which roles a side offers, given the roles, the retired ones held by an open link, and the chosen id. */
export function offeredOnSide(roles: readonly StoredRole[], held: ReadonlySet<string>, chosenId: string | null): RoleChoice[] {
  const wanted = roles.filter((role) => !role.retired || held.has(role.id) || role.id === chosenId);
  const lastActiveOrder = Math.max(0, ...roles.filter((role) => !role.retired).map((role) => role.order ?? 0));
  const byOrder = byConfiguredOrder(lastActiveOrder + 1);
  const active = wanted.filter((role) => !role.retired).sort(byOrder);
  const retired = wanted.filter((role) => role.retired).sort(byOrder);
  return [...active, ...retired].map(({ id, name, retired: isRetired }) => ({ id, name, retired: isRetired }));
}

/** The roles to offer, per side, for one signed-in user and the roles already read. */
export async function roleChoicesOf(reader: RegisterReader, roles: readonly StoredRole[], lens: RoleLensChoice): Promise<RoleLensChoices> {
  const held = await retiredRolesHeld(reader, roles.filter((role) => role.retired).map((role) => role.id));
  return {
    internalRoles: offeredOnSide(roles.filter((role) => role.side === "client"), held, lens.internalRole),
    externalRoles: offeredOnSide(roles.filter((role) => role.side === "stakeholder"), held, lens.externalRole),
  };
}
