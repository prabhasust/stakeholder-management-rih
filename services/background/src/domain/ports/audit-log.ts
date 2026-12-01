// Port: the audit log, the only place a person's identifier is kept (D-B2). With F-008 it writes to SYS-011.
import type {
  AuditAction, CallerKind, DiscardReasonCategory, TriggerRule,
} from "../job";

export interface AuditRecordInput {
  action: AuditAction;
  jobId: string;
  runId?: string;
  itemRef?: string;
  triggerRule: TriggerRule;
  callerKind: CallerKind;
  /** Present when the caller's token was valid; absent for `unauthenticated`. */
  userId?: string;
  /** For refusals: a trigger refusal reason, or `elevation-required`. */
  reasonCategory?: string;
  discardReasonCategory?: DiscardReasonCategory;
  /** Free text for a discard. Kept only here, never in the run history (DEC-F012-05). */
  discardReason?: string;
  elevationRef?: string;
}

export interface AuditLog {
  /** Writes one record. Rejects when the audit log is unavailable: the caller must then refuse the action. */
  write(record: AuditRecordInput): Promise<{ auditRecordId: string }>;
  /** Whether the audit log can take a record now (used by readiness). */
  isAvailable(): boolean;
}
