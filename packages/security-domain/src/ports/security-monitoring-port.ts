import type { SecurityEvent } from "./records";

/** CON-13: sends events to the security monitoring tool. Called only by the dispatch job. */
export interface SecurityMonitoringPort {
  /** One to 100 events; the key is the same for a retry of the same batch, so the tool can ignore a repeat. */
  sendEvents(batch: readonly SecurityEvent[], idempotencyKey: string): Promise<void>;
}
