// The records the ports pass around (data-model.md sections 1 to 3).
// Times are ISO 8601 text, so a stored row can be compared byte for byte (TS-RPT-02b).

export type SensitivityLevel = "general" | "sensitive" | "restricted";

export type SecurityEventType =
  | "signin"
  | "record.read"
  | "record.change"
  | "record.export"
  | "access.denied"
  | "permission.change"
  | "admin.action"
  | "privilege.elevated"
  | "ai.query"
  | "flow.failed";

export type EventResult = "allowed" | "denied" | "failed";

export type ElevationStep =
  | "requested"
  | "refused_at_submission"
  | "approved"
  | "refused"
  | "approval_refused_by_hub"
  | "lapsed"
  | "started"
  | "ended"
  | "ended_early"
  | "removal_failed";

/** Why a request was refused when it was submitted (data-model.md section 1). */
export type SubmissionRefusal = "role_not_on_list" | "over_maximum" | "tool_unavailable";

/** Why the hub refused an approval it read from the tool (data-model.md section 1). */
export type HubApprovalRefusal =
  | "approver_in_support_group"
  | "approver_not_in_approver_group"
  | "approver_is_requester"
  | "approval_after_lapse";

/** A step written to the step table that is never sent as an event (ADR-001). */
export type StoreOnlyStep = "tool_accepted";

/** The two lists the reconcile job reads from the privileged access tool; each has one stored cursor (D-CUR). */
export type PamFeed = "requests" | "approval_attempts";

/** The shared error categories; the outbox keeps one, never vendor text. */
export type ErrorCategory =
  | "unauthorised"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "throttled"
  | "unavailable"
  | "timeout"
  | "bad_data"
  | "duplicate";

/** Written once when a request is accepted. Nothing about the outcome is on this row. */
export interface ElevationRequestRecord {
  requestId: string;
  requesterId: string;
  role: string;
  scopesOpened: string[];
  levelsOpened: SensitivityLevel[];
  reason: string;
  requestedMinutes: number;
  submittedAt: string;
}

/** One later happening in a request's life. Each is a new row. */
export interface ElevationStepRecord {
  stepId: string;
  requestId: string;
  step: ElevationStep | StoreOnlyStep;
  at: string;
  actorId: string;
  detailCode: string | null;
  toolRequestId?: string;
  toolDecidedAt?: string;
}

/** The nine fields sent to the security monitoring tool, and no others (FR-010). */
export interface SecurityEvent {
  time: string;
  source: string;
  type: SecurityEventType;
  user: string;
  scope: string;
  sensitivity: SensitivityLevel;
  record: { table: string; id: string };
  result: EventResult;
  detail: string;
}

export type OutboxStatus = "pending" | "delivered" | "held";

export interface SecurityEventOutboxEntry {
  eventKey: string;
  event: SecurityEvent;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: string;
  lastErrorCategory: ErrorCategory | null;
}

/** The only columns of an outbox entry that may change. */
export type DeliveryUpdate = Partial<
  Pick<SecurityEventOutboxEntry, "status" | "attempts" | "nextAttemptAt" | "lastErrorCategory">
>;

export interface ReadCursor {
  feed: PamFeed;
  /** The tool's own string, kept as given. Absent until the first read completes, or after a refused cursor is cleared. */
  cursor: string | undefined;
  updatedAt: string;
}

/** The only columns of a cursor row that may change. */
export type CursorUpdate = Pick<ReadCursor, "cursor" | "updatedAt">;
