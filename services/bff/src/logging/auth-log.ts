// The sign-in log's shape and port (FR-011, NFR-SEC-L01). One entry per request that reaches the backend.
// The entry has no field for a token, a display name or a user principal name, so none can be logged by mistake.
import type { ConnectorMode } from "../../../../connectors/shared/types";
import type { RefusalReason } from "../auth/token-verifier";

export type AuthEventType = "sign_in.succeeded" | "request.refused";
/** Refusals that are not about the token have their own reasons. */
export type LogReason = RefusalReason | "bad_request" | "throttled" | "identity_unavailable"
  // F-041: why a send sent nothing. The caller is only told that it was not sent.
  | "no_class_approved" | "location_not_approved" | "no_field_passes"
  // F-041: why the webhook entry point refused a delivery (its other reasons are above).
  | "signature_missing" | "signature_malformed" | "signature_mismatch" | "sending_time_outside_window"
  | "unsupported_media_type" | "body_too_large" | "inbox_unavailable" | "webhook_secret_unavailable"
  // F-039: why a Dynamics 365 read gave no data. The caller is told only the problem type (FR-013).
  | "connector_disabled" | "target_refused" | "target_failed" | "action_not_offered" | "caller_not_allowed_on_route" | "role_refused";

export interface AuthLogEntry {
  eventType: AuthEventType;
  outcome: "succeeded" | "refused";
  /** Only on a refusal. */
  reason?: LogReason;
  requestId: string;
  /** Only when a validated token supplied it; never for a refused request. */
  objectId?: string;
  mode: ConnectorMode;
}

export interface AuthLog {
  write(entry: AuthLogEntry): void;
}
