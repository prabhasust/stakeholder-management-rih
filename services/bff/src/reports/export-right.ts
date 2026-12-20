// F-027: who may take a report out of the hub (data-model section 7; FR-017, FR-020, NFR-SEC-D03). The right is read from
// F-006's role rights, so no role name is written here.
import { ROLE_RIGHTS, type UserAccess } from "../../../../packages/access-model";
import type { ViewId } from "./report-types";

/**
 * Whether the user may export business records whoever's they are. An engager may export only their own, and a report
 * holds other people's, so that is not enough (Q4).
 */
export function mayExportBusiness(user: UserAccess): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role].export.some((grant) => grant.kindClass === "business" && grant.condition === "any"));
}

/**
 * Whether the user may export one view. The board pack is the export of the Board view, so it needs nothing more.
 * @param opened the views the user's roles open
 */
export function mayExportView(user: UserAccess, opened: readonly ViewId[], view: ViewId): boolean {
  return opened.includes(view) && mayExportBusiness(user);
}
