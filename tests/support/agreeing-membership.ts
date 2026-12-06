// A membership source for the tests written before F-009 (F-004, F-006, F-010). Those tests are about the token and
// the hub rules, not the directory, so here the directory agrees with every token: every user is enabled, holds every
// group the token claims, and was read just now. With it, F-009's step 5a changes nothing those tests check.
// F-009's own tests never use it: they build real records (tests/unit/auth-decision-membership.test.ts).
import type { MembershipSource } from "../../services/bff/src/auth/auth-decision";
import type { MembershipEntry, MembershipRecord } from "../../services/bff/src/directory-access/membership-record";

/** Holds every group. It lists none, so the gain rule (rule 4) never finds a group the token lacks. */
class EveryGroup extends Set<string> {
  public override has(): boolean {
    return true;
  }
}

/** Has an enabled entry for every user asked about. */
class EveryUserEnabled extends Map<string, MembershipEntry> {
  public override get(directoryObjectId: string): MembershipEntry {
    return { directoryObjectId, accountEnabled: true, groupIds: new EveryGroup(), groupSeenAt: new Map() };
  }
}

export function agreeingMembership(): MembershipSource {
  const clock = { now: () => new Date() };
  const record = (): MembershipRecord => ({ readAt: clock.now(), entries: new EveryUserEnabled() });
  return { record, clock, maxAgeMinutes: 60 };
}
