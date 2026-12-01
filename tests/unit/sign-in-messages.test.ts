// FR-008, FR-009, NFR-001, NFR-UX-09: each situation shows the exact text in plan.md "Draft messages".
import { describe, expect, it } from "vitest";
import { messageFor } from "../../apps/web/src/features/sign-in/sign-in-messages";

const accessText = "Your account does not have access to the hub. Ask your administrator if you need access.";
const downText = "The sign-in service is not available right now. Please try again later.";
const wrongText = "Something went wrong while signing in. Please try again.";

describe("sign-in messages", () => {
  it.each([
    ["cancelled", "You could not be signed in. You are not signed in. Please try again or contact your administrator."],
    ["not_signed_in", "We could not confirm your sign-in. Please sign in again."],
    ["not_allowed", accessText],
    ["guest_account", accessText],
    ["down", downText],
    ["identity_unavailable", downText],
    ["bad_data", wrongText],
    ["duplicate", wrongText],
    ["slow_notice", "Signing in is taking longer than usual."],
    ["time_limit", "We could not sign you in in time. Please try again."],
    ["session_timeout", "Your session has ended. Please sign in again."],
  ] as const)("%s gives its exact text", (situation, text) => {
    expect(messageFor(situation)).toBe(text);
  });

  it("throttled fills in the seconds from Retry-After", () => {
    expect(messageFor("throttled", { retryAfterSeconds: 30 })).toBe(
      "The sign-in service is busy. Please try again in 30 seconds.",
    );
  });

  it("throttled with no Retry-After still gives a sentence with no placeholder left in it", () => {
    expect(messageFor("throttled")).not.toContain("{");
  });
});
