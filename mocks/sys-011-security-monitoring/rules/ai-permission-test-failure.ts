// Alert rule `ai_permission_test_failure` (FR-013, NFR-AI-05): an AI query whose permission test failed.
import type { SecurityEvent } from "../../../packages/security-domain/src/ports";
import { detailValue } from "./event-detail";

export function isAiPermissionTestFailure(event: SecurityEvent): boolean {
  return event.type === "ai.query" && detailValue(event.detail, "permissionTest") === "failed";
}
