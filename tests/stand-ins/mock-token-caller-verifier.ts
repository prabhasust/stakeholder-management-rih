// Stand-in for the F-004 token check: the F-002 mock-token rule. TEST CODE ONLY (D-Q7, T-21).
// It must never be imported by anything under services/: a deployable service built on it would
// accept a made-up token. main.ts refuses it in a client environment by its `kind`.
import { randomUUID } from "node:crypto";
import type { CallerKind, VerifierKind } from "../../services/background/src/domain/job";
import type { CallerVerifier, VerifiedCaller } from "../../services/background/src/domain/ports/caller-verifier";

export interface MockTokenCallerVerifier extends CallerVerifier {
  readonly kind: "mock-token";
  /**
   * Mints a `MOCK-TOKEN-` token bound to one persona (a caller kind and, for a person, a user id and the token's
   * groups claim, which F-006's job-action decision reads).
   */
  issueToken(callerKind: CallerKind, userId?: string, groups?: readonly string[]): string;
}

export function createMockTokenCallerVerifier(): MockTokenCallerVerifier {
  const personas = new Map<string, VerifiedCaller>();
  const kind: VerifierKind = "mock-token";

  return {
    kind: kind as "mock-token",
    issueToken(callerKind, userId, groups) {
      const bearer = `MOCK-TOKEN-${randomUUID()}`;
      const persona: VerifiedCaller = userId === undefined ? { callerKind } : { callerKind, userId };
      personas.set(bearer, groups === undefined ? persona : { ...persona, groups: [...groups] });
      return bearer;
    },
    async verify(bearer) {
      const persona = bearer?.startsWith("MOCK-TOKEN-") ? personas.get(bearer) : undefined;
      return persona ? { ...persona } : { callerKind: "unauthenticated" };
    },
  };
}
