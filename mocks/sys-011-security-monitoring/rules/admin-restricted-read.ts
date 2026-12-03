// Alert rule `admin_restricted_read` (FR-013, D-ALR): an administrator reading a restricted record.
// The event says so with `adminRole`, whose two values are in data-model.md section 1.
import type { SecurityEvent } from "../../../packages/security-domain/src/ports";
import { detailValue } from "./event-detail";

const ADMIN_ROLES = ["support_admin", "hub_administrator"];

export function isAdminRestrictedRead(event: SecurityEvent): boolean {
  if (event.type !== "record.read" || event.sensitivity !== "restricted") return false;
  const adminRole = detailValue(event.detail, "adminRole");
  return adminRole !== undefined && ADMIN_ROLES.includes(adminRole);
}
