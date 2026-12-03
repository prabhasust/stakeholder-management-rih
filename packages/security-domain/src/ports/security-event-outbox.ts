import type { DeliveryUpdate, SecurityEvent, SecurityEventOutboxEntry } from "./records";

/**
 * Events waiting to be sent (FR-012). This is working state, not an audit record:
 * the delivery columns may change, the event may not, and nothing is deleted.
 */
export interface SecurityEventOutbox {
  /** A second insert with the same key is ignored and reported as a duplicate. */
  insert(eventKey: string, event: SecurityEvent, firstAttemptAt: string): Promise<"inserted" | "duplicate">;
  /** Pending entries whose `nextAttemptAt` has come, oldest insert first. */
  listDue(now: Date): Promise<SecurityEventOutboxEntry[]>;
  /** Changes only the four delivery columns; refuses any other key and an unknown `eventKey`. */
  recordDelivery(eventKey: string, update: DeliveryUpdate): Promise<void>;
}
