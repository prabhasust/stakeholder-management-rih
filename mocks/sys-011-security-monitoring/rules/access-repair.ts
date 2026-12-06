// Alert rule `access_repair` (F-006 FR-028, FR-034, AM-16): every repair of the hub's access settings. A repair
// is sent as `admin.action` with `action=repair_restore` or `action=repair_map_group` in its detail.
import type { SecurityEvent } from "../../../packages/security-domain/src/ports";
import { detailValue } from "./event-detail";

const REPAIR_ACTIONS = ["repair_restore", "repair_map_group"];

export function isAccessRepair(event: SecurityEvent): boolean {
  const action = detailValue(event.detail, "action");
  return event.type === "admin.action" && action !== undefined && REPAIR_ACTIONS.includes(action);
}
