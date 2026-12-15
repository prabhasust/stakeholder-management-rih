// F-023 T062 (FR-013; ADR-F023-04): an escalation event's id comes from the risk and the version that was escalated.
// A second attempt to escalate that version would make the same id, which the store holds only once.
import { uuidVersion5 } from "../assistant/document-log-id";

/** Fixed for good: F-032 reads the events by these ids. A random uuid with no meaning of its own. */
const ESCALATION_EVENT_NAMESPACE = "8c1f4d6a-2b39-4a85-9e07-5d1c3f7a2e64";

export function escalationEventId(riskId: string, riskVersion: string): string {
  return uuidVersion5(ESCALATION_EVENT_NAMESPACE, `${riskId}:${riskVersion}`);
}
