// Alert rule `privilege_elevation` (FR-013): the start of an elevation, and only the start step.
import type { SecurityEvent } from "../../../packages/security-domain/src/ports";
import { detailValue } from "./event-detail";

export function isPrivilegeElevation(event: SecurityEvent): boolean {
  return event.type === "privilege.elevated" && detailValue(event.detail, "step") === "started";
}
