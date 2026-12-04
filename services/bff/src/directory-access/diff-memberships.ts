// The access changes between two successful reads (FR-011, data-model §5). Pure: no clock, no I/O.
// A change made and undone between two reads is not seen here: the directory's own audit records it (G2 feedback 1,
// Blocking 2). Each change found becomes one permission.change event (access-change-events.ts).
import type { AccessChange, MembershipEntry, MembershipRecord } from "./membership-record";

const NO_GROUPS: ReadonlySet<string> = new Set();

/** One user's changes, in a fixed order: removals, then additions, then the account. */
function changesOfUser(
  directoryObjectId: string,
  previous: MembershipEntry | undefined,
  next: MembershipEntry | undefined,
  observedAt: Date,
): AccessChange[] {
  const before = previous?.groupIds ?? NO_GROUPS;
  const after = next?.groupIds ?? NO_GROUPS;
  const removed = [...before].filter((groupId) => !after.has(groupId)).sort();
  const added = [...after].filter((groupId) => !before.has(groupId)).sort();

  const changes: AccessChange[] = [
    ...removed.map((groupId): AccessChange => ({ directoryObjectId, kind: "group_removed", groupId, observedAt })),
    ...added.map((groupId): AccessChange => ({ directoryObjectId, kind: "group_added", groupId, observedAt })),
  ];
  // The account state is compared only for a user in both reads: a user who appears or disappears is told by groups.
  if (previous && next && previous.accountEnabled !== next.accountEnabled) {
    changes.push({ directoryObjectId, kind: next.accountEnabled ? "account_enabled" : "account_disabled", observedAt });
  }
  return changes;
}

/** Every difference between two consecutive successful reads, ordered by user so the result never depends on map order. */
export function diffMemberships(previous: MembershipRecord, next: MembershipRecord, observedAt: Date): AccessChange[] {
  const users = [...new Set([...previous.entries.keys(), ...next.entries.keys()])].sort();
  return users.flatMap((user) => changesOfUser(user, previous.entries.get(user), next.entries.get(user), observedAt));
}
