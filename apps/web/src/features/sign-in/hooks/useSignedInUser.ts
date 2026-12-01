// Asks the backend who the signed-in user is and turns any failure into a situation to show (FR-001, FR-003, FR-004).
import { BffError, type BffClient, type SignedInUser } from "../../../shared/api/bff-client";
import { SignInError, type Situation } from "../../../shared/situation";
import { getSignedInUser } from "../api/get-signed-in-user";

export type UserResult =
  | { kind: "user"; user: SignedInUser }
  | { kind: "failed"; situation: Situation; retryAfterSeconds?: number };

/** Calls GET /api/me once. Never throws: the outcome is a user or a situation. */
export async function fetchSignedInUser(bff: BffClient): Promise<UserResult> {
  try {
    return { kind: "user", user: await getSignedInUser(bff) };
  } catch (error) {
    if (error instanceof BffError) return { kind: "failed", situation: error.situation, retryAfterSeconds: error.retryAfterSeconds };
    // Not a BffError: the sign-in client could not give a token, or the identity service could not be reached.
    if (error instanceof SignInError) return { kind: "failed", situation: error.situation, retryAfterSeconds: error.retryAfterSeconds };
    return { kind: "failed", situation: "down" };
  }
}
