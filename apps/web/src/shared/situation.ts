// The situations a sign-in can end in. Shared by the backend client and the sign-in screens (FR-008, FR-009).

export type Situation =
  | "cancelled"
  | "not_signed_in"
  | "not_allowed"
  | "guest_account"
  | "down"
  | "identity_unavailable"
  | "throttled"
  | "bad_data"
  | "duplicate"
  | "slow_notice"
  | "time_limit"
  | "session_timeout";
