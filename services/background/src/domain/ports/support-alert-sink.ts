// Port: support alerts to the security monitoring tool through CON-13 (D-Q1).
// The alert holds five fields, and for a job that asks for it the item's id; nothing else (FR-005, BE-20).
import type { FailureCategory } from "../job";

export interface SupportAlert {
  alertId: string;
  jobId: string;
  runId: string;
  occurredAt: string;
  failureCategory: FailureCategory;
  /** The held item's id, for the jobs F-041 adds (CR-F041-04). Never content. */
  itemRef?: string;
}

export interface AlertDeliveryResult {
  status: "accepted" | "refused" | "unavailable";
}

/** What the outbox calls to send one alert. CON-13 (F-008) fills this in; a test double does for F-012. */
export interface AlertDelivery {
  deliver(alert: SupportAlert): Promise<AlertDeliveryResult>;
}

export interface SupportAlertSink {
  /** Keeps the alert and tries to send it. A second call with the same `alertId` changes nothing. */
  raise(alert: SupportAlert): Promise<void>;
  /** Tries again for every alert not yet accepted, under the same `alertId`. */
  flush(): Promise<void>;
  pendingCount(): number;
  /** `circuit-open` while the last send was refused or the target was down. */
  readiness(): "ok" | "circuit-open";
}
