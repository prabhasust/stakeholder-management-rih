// Port: who is calling. Returns the caller kind from the verified token only, never from the request body (BE-09).
import type { CallerKind, VerifierKind } from "../job";

export interface VerifiedCaller {
  callerKind: CallerKind;
  /** Present for a signed-in person. Goes to the audit log only (D-B2). */
  userId?: string;
  /**
   * The verified token's groups claim, for a signed-in person (F-006 FR-025). A job action is decided from these and
   * the access settings, never from `callerKind`. Absent (no claim) gives no role.
   */
  groups?: readonly string[];
}

export interface CallerVerifier {
  /** Set by the verifier itself, so `main.ts` can refuse a mock-token verifier in a client environment (T-21). */
  readonly kind: VerifierKind;
  /** A missing or invalid bearer gives `unauthenticated`. */
  verify(bearer: string | undefined): Promise<VerifiedCaller>;
}
