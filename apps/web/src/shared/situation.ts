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
  | "session_timeout"
  // F-018: single sign-on in the Teams tab did not work.
  | "teams_failed";

/** A sign-in that ended in one of the situations above, with the wait time when the identity service gave one. */
export class SignInError extends Error {
  public constructor(
    public readonly situation: Situation,
    public readonly retryAfterSeconds?: number,
  ) {
    super(situation);
  }
}
