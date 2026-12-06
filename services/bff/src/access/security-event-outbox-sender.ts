// The product SecurityEventSender: an adapter over F-008's enqueueSecurityEvent (P-A, tasks feedback 2 item 8;
// DEC-F006-06). F-008 declares no sender of its own. Every event passes F-008's builder before it is queued, and a
// refusal by that builder (SecurityEventRefused) is passed on unchanged, never swallowed.
import { enqueueSecurityEvent } from "../../../../packages/security-domain/src/events/outbox";
import type { Clock, SecurityEvent, SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import type { SecurityEventSender } from "./security-events";

export function createOutboxSecurityEventSender(outbox: SecurityEventOutbox, clock: Clock): SecurityEventSender {
  return {
    send: (event: SecurityEvent, eventKey: string) => enqueueSecurityEvent(outbox, clock, eventKey, event),
  };
}
