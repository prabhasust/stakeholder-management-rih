// The plain-English messages for every sign-in situation (FR-008, FR-009, NFR-001, NFR-UX-09).
// The text is the "Draft messages" table in plan.md. A named reviewer checks the reading level at G5.

import type { Situation } from "../../shared/situation";

export type { Situation };

const noAccess = "Your account does not have access to the hub. Ask your administrator if you need access.";
const serviceDown = "The sign-in service is not available right now. Please try again later.";
// F-009 (CR-F009-01, product owner): the backend's 503 means it cannot confirm the person's access, not that sign-in is
// down. The words are the shell's too (shell-messages.ts `accessUnconfirmed`).
const cannotConfirmAccess = "We can't confirm your access right now. Try again in a few minutes.";
const wentWrong = "Something went wrong while signing in. Please try again.";

// When the identity service gives no wait time, the sentence says "a little while" rather than leave a hole.
const noWaitTime = "The sign-in service is busy. Please try again in a little while.";

/** The message to show for one situation. `retryAfterSeconds` is the Retry-After value, for `throttled`. */
export function messageFor(situation: Situation, options: { retryAfterSeconds?: number } = {}): string {
  switch (situation) {
    case "cancelled":
      return "You could not be signed in. You are not signed in. Please try again or contact your administrator.";
    case "not_signed_in":
      return "We could not confirm your sign-in. Please sign in again.";
    case "not_allowed":
    case "guest_account":
      return noAccess;
    case "down":
      return serviceDown;
    case "identity_unavailable":
      return cannotConfirmAccess;
    case "throttled":
      return options.retryAfterSeconds === undefined
        ? noWaitTime
        : `The sign-in service is busy. Please try again in ${options.retryAfterSeconds} seconds.`;
    case "bad_data":
    case "duplicate":
      return wentWrong;
    case "slow_notice":
      return "Signing in is taking longer than usual.";
    case "time_limit":
      return "We could not sign you in in time. Please try again.";
    case "session_timeout":
      return "Your session has ended. Please sign in again.";
    case "teams_failed":
      return "We couldn't sign you in through Teams. Sign in to continue.";
  }
}
