// A test-only CallerAuthenticator (plan: F-004 supplies the real one). A token here is just a name the test chose;
// nothing about it is a real token, and it must never be used outside tests.
import type { Caller, CallerAuthenticator } from "../../packages/security-domain/src/ports";

export function createTestAuthenticator(callers: Readonly<Record<string, Caller>>): CallerAuthenticator {
  return {
    async authenticate(credential) {
      return credential === undefined ? undefined : callers[credential];
    },
  };
}
