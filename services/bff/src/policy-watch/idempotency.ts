// F-045 T020 (FR-007, FR-008, FR-010; P7 kept-reply rule): serves one write once per Idempotency-Key, on F-006's and F-014's pattern.
// The order is the contract's: the caller's sight and role right are decided again first, so a repeat that is now refused is refused
// (and logged by the decide step) and never answered from a kept reply; only then is a kept reply given, with no store call and no
// second entry; a repeat sent while the first is still being served waits for it, so two sends at once change once.
import type { RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { once } from "../api/register-write-doors";
import type { VerifiedClaims } from "../auth/token-verifier";

/** What the decide step gives back: nothing when the caller may go on, or the refusal to answer with. */
export type DecideAgain = () => Promise<RegisterDoorOutcome | undefined>;

/**
 * The `decideAgain` step of a door that has just decided the caller once: the first call to it passes, and every later one decides again
 * (so a repeat that is now refused is refused). `decideNow` gives the refusal, or undefined when the caller may go on.
 */
export function decideAgainAfterFirst(decideNow: DecideAgain): DecideAgain {
  let first = true;
  return async () => {
    if (first) { first = false; return undefined; }
    return decideNow();
  };
}

export async function servedOnce(
  services: Pick<RegisterDoorServices, "replies">,
  call: { claims: VerifiedClaims; route: { operation: string; id?: string } },
  key: string,
  decideAgain: DecideAgain,
  change: () => Promise<RegisterDoorOutcome>,
): Promise<RegisterDoorOutcome> {
  // Without kept replies a repeat could change twice, so the door fails closed.
  if (services.replies === undefined) return { kind: "problem", problem: { kind: "unavailable" } };
  const refusal = await decideAgain();
  if (refusal !== undefined) return refusal;
  return once(services, call, key, change);
}
