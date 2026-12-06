// Alert rule `flow_failure` (FR-013): any flow failure event.
import type { SecurityEvent } from "../../../packages/security-domain/src/ports";

export function isFlowFailure(event: SecurityEvent): boolean {
  return event.type === "flow.failed";
}
