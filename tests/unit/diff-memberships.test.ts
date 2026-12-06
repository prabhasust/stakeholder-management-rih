// T020 (FR-011): every difference between two successful reads is one access change (data-model §5).
// Pure: two records in, a list of changes out. Synthetic ids only.
import { describe, expect, it } from "vitest";
import { diffMemberships } from "../../services/bff/src/directory-access/diff-memberships";
import type { MembershipEntry, MembershipRecord } from "../../services/bff/src/directory-access/membership-record";

const ALICE = "0e5a1000-0000-5000-8000-00000000f101";
const BRUNO = "0e5a1000-0000-5000-8000-00000000f102";
const GROUP_A = "0e5a1000-0000-5000-8000-00000000f1a1";
const GROUP_B = "0e5a1000-0000-5000-8000-00000000f1a2";
const SEEN = new Date("2026-12-04T09:00:00Z");
const OBSERVED = new Date("2026-12-04T10:05:00Z");

function entry(user: string, groups: string[], accountEnabled = true): MembershipEntry {
  return { directoryObjectId: user, accountEnabled, groupIds: new Set(groups), groupSeenAt: new Map(groups.map((g) => [g, SEEN])) };
}

function recordOf(...entries: MembershipEntry[]): MembershipRecord {
  return { readAt: SEEN, entries: new Map(entries.map((e) => [e.directoryObjectId, e])) };
}

describe("diffMemberships (FR-011, data-model §5)", () => {
  it("TS-F009-EVT-02 FR-011 two identical reads give no change (a change removed and added back between reads)", () => {
    expect(diffMemberships(recordOf(entry(ALICE, [GROUP_A])), recordOf(entry(ALICE, [GROUP_A])), OBSERVED)).toEqual([]);
  });

  it("TS-F009-EVT-01 FR-011 a user who appears is one group_added per group", () => {
    const changes = diffMemberships(recordOf(), recordOf(entry(ALICE, [GROUP_A, GROUP_B])), OBSERVED);
    expect(changes).toEqual([
      { directoryObjectId: ALICE, kind: "group_added", groupId: GROUP_A, observedAt: OBSERVED },
      { directoryObjectId: ALICE, kind: "group_added", groupId: GROUP_B, observedAt: OBSERVED },
    ]);
  });

  it("TS-F009-EVT-01 FR-011 a user who disappears is one group_removed per group", () => {
    const changes = diffMemberships(recordOf(entry(BRUNO, [GROUP_A, GROUP_B])), recordOf(), OBSERVED);
    expect(changes.map((c) => [c.kind, c.groupId])).toEqual([["group_removed", GROUP_A], ["group_removed", GROUP_B]]);
  });

  it("TS-F009-EVT-01 FR-011 a mover is one group_removed and one group_added", () => {
    const changes = diffMemberships(recordOf(entry(ALICE, [GROUP_A])), recordOf(entry(ALICE, [GROUP_B])), OBSERVED);
    expect(changes.map((c) => [c.directoryObjectId, c.kind, c.groupId])).toEqual([
      [ALICE, "group_removed", GROUP_A],
      [ALICE, "group_added", GROUP_B],
    ]);
  });

  it("TS-F009-EVT-01 FR-011 an account switched off or on is account_disabled or account_enabled, with no group", () => {
    const off = diffMemberships(recordOf(entry(ALICE, [GROUP_A])), recordOf(entry(ALICE, [GROUP_A], false)), OBSERVED);
    expect(off).toEqual([{ directoryObjectId: ALICE, kind: "account_disabled", observedAt: OBSERVED }]);
    const on = diffMemberships(recordOf(entry(ALICE, [GROUP_A], false)), recordOf(entry(ALICE, [GROUP_A])), OBSERVED);
    expect(on).toEqual([{ directoryObjectId: ALICE, kind: "account_enabled", observedAt: OBSERVED }]);
  });

  it("TS-F009-EVT-01 FR-011 a leaver kept as a disabled entry with no group is account_disabled and one group_removed per group", () => {
    const changes = diffMemberships(recordOf(entry(ALICE, [GROUP_A])), recordOf(entry(ALICE, [], false)), OBSERVED);
    expect(changes.map((c) => c.kind).sort()).toEqual(["account_disabled", "group_removed"]);
  });

  it("TS-F009-EVT-01 FR-011 changes are listed in a fixed order: by user, then removals, additions, account", () => {
    const changes = diffMemberships(
      recordOf(entry(BRUNO, [GROUP_A]), entry(ALICE, [GROUP_A])),
      recordOf(entry(BRUNO, [GROUP_B]), entry(ALICE, [GROUP_B])),
      OBSERVED,
    );
    expect(changes.map((c) => c.directoryObjectId)).toEqual([ALICE, ALICE, BRUNO, BRUNO]);
  });
});
