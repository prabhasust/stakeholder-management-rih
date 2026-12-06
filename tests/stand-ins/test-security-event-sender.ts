// A test-only SecurityEventSender (F-006 DEC-F006-06, T022). It runs F-008's own builder, exactly as the product
// sender does through enqueueSecurityEvent, and keeps what it accepted in memory so a test can read the events.
// A key sent twice is a duplicate, as in F-008's outbox.
import { buildSecurityEvent } from "../../packages/security-domain/src/events/security-event";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import type { SecurityEventSender } from "../../services/bff/src/access/security-events";

export interface TestSecurityEventSender extends SecurityEventSender {
  /** Every accepted event with its key, in the order sent. */
  readonly sent: Array<{ eventKey: string; event: SecurityEvent }>;
}

export function createTestSecurityEventSender(): TestSecurityEventSender {
  const sent: TestSecurityEventSender["sent"] = [];
  return {
    sent,
    async send(event, eventKey) {
      const checked = buildSecurityEvent(event);
      if (sent.some((entry) => entry.eventKey === eventKey)) return "duplicate";
      sent.push({ eventKey, event: checked });
      return "inserted";
    },
  };
}
