// T020 (FR-003, FR-010, FR-011, FR-013): the directory pick-up over a stub directory and a clock the test moves.
// What a caller observes: the run result, the membership record, the calls made and the changes recorded.
// Synthetic ids only.
import { describe, expect, it } from "vitest";
import type { DirectoryMemberAccount } from "../../connectors/entra-directory";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../../connectors/shared/result";
import type { SharedErrorCategory } from "../../connectors/shared/types";
import type { AccessChangeEvents } from "../../services/bff/src/directory-access/access-change-events";
import { createDirectoryPickup, type PickupLogLine } from "../../services/bff/src/directory-access/directory-pickup";
import type { AccessChange } from "../../services/bff/src/directory-access/membership-record";
import type { PickupHealth } from "../../services/bff/src/directory-access/pickup-health";
import type { DirectoryPickupSettings } from "../../services/bff/src/directory-access/pickup-settings";
import { createFakeClock, type FakeClock } from "../support/fake-clock";

const GROUP_A = "0e5a1000-0000-5000-8000-00000000f2a1";
const GROUP_B = "0e5a1000-0000-5000-8000-00000000f2a2";
const ALICE = "0e5a1000-0000-5000-8000-00000000f201";
const BRUNO = "0e5a1000-0000-5000-8000-00000000f202";
const START = new Date("2026-12-04T10:00:00Z");

const SETTINGS: DirectoryPickupSettings = {
  groupIds: [GROUP_A, GROUP_B], everyMinutes: 15, anchor: "00:00:00Z",
  membershipMaxAgeMinutes: 60, alertAfterMinutes: 30, callTimeLimitSeconds: 20, retryLimit: 3,
};

/** A directory the test edits between reads. Each read moves the clock on, as a slow run does. */
class StubDirectory {
  members = new Map<string, DirectoryMemberAccount[]>([[GROUP_A, []], [GROUP_B, []]]);
  accounts = new Map<string, DirectoryMemberAccount>();
  failingGroup: { groupId: string; category: SharedErrorCategory } | undefined;
  accountFailure: SharedErrorCategory | undefined;
  groupCalls: string[] = [];
  accountCalls: string[] = [];
  /** When set, a read waits for the test to let it go, so a second runNow can arrive while it runs. */
  hold: Promise<void> | undefined;

  constructor(private readonly clock: FakeClock) {}

  setMember(groupId: string, objectId: string, accountEnabled = true): void {
    this.members.set(groupId, [...(this.members.get(groupId) ?? []).filter((m) => m.objectId !== objectId), { objectId, accountEnabled }]);
    this.accounts.set(objectId, { objectId, accountEnabled });
  }

  removeMember(groupId: string, objectId: string): void {
    this.members.set(groupId, (this.members.get(groupId) ?? []).filter((m) => m.objectId !== objectId));
  }

  async listGroupMemberAccounts(groupId: string): Promise<ConnectorResult<DirectoryMemberAccount[]>> {
    if (this.hold) await this.hold;
    this.groupCalls.push(groupId);
    this.clock.advanceMinutes(5);
    if (this.failingGroup?.groupId === groupId) {
      return createFailureResult({ operation: "listGroupMemberAccounts", category: this.failingGroup.category, durationMilliseconds: 0, retryCount: 3 });
    }
    return createSuccessResult({ operation: "listGroupMemberAccounts", value: [...(this.members.get(groupId) ?? [])] });
  }

  async getUserAccount(objectId: string): Promise<ConnectorResult<DirectoryMemberAccount>> {
    this.accountCalls.push(objectId);
    if (this.accountFailure) return createFailureResult({ operation: "getUserAccount", category: this.accountFailure, durationMilliseconds: 0, retryCount: 3 });
    const account = this.accounts.get(objectId);
    if (!account) return createFailureResult({ operation: "getUserAccount", category: "not_found", durationMilliseconds: 0, retryCount: 0 });
    return createSuccessResult({ operation: "getUserAccount", value: { ...account } });
  }
}

function world() {
  const clock = createFakeClock(START);
  const directory = new StubDirectory(clock);
  const recorded: { changes: AccessChange[]; readSlot: Date }[] = [];
  const healthCalls: string[] = [];
  const log: PickupLogLine[] = [];
  const events: AccessChangeEvents = {
    recordChanges: async (changes, readSlot) => { recorded.push({ changes: [...changes], readSlot }); },
    recordLatePickup: async () => {},
  };
  const health: PickupHealth = {
    onSuccess: (startedAt) => { healthCalls.push(`success:${startedAt.toISOString()}`); },
    onFailure: (_at, category) => { healthCalls.push(`failure:${category}`); },
    check: async () => { healthCalls.push("check"); },
    snapshot: () => ({ lastSuccessAt: START, lastSuccessSlot: START }),
  };
  const pickup = createDirectoryPickup({ directory, settings: SETTINGS, clock, events, health, log: (line) => log.push(line) });
  return { clock, directory, recorded, healthCalls, log, pickup };
}

describe("directory pick-up: one read of every pick-up group (FR-013)", () => {
  it("TS-F009-SIM-01 FR-013 runNow runs one read of every group", async () => {
    const { directory, pickup } = world();
    const result = await pickup.runNow();
    expect(result.kind).toBe("succeeded");
    expect(directory.groupCalls).toEqual([GROUP_A, GROUP_B]);
  });

  it("TS-F009-SIM-01 FR-013 a second runNow while a run is in progress returns that run, not a new one", async () => {
    const { directory, pickup } = world();
    let release!: () => void;
    directory.hold = new Promise((resolve) => { release = resolve; });
    const first = pickup.runNow();
    const second = pickup.runNow();
    release();
    directory.hold = undefined;
    const [a, b] = await Promise.all([first, second]);
    expect(b).toBe(a);
    expect(directory.groupCalls).toEqual([GROUP_A, GROUP_B]);
  });
});

describe("directory pick-up: the record and its time (FR-010, data-model §1)", () => {
  it("TS-F009-CONF-08 FR-010 readAt is the clock reading taken before the first group request, not the finish", async () => {
    const { pickup } = world();
    const result = await pickup.runNow();
    // Two groups at five minutes each: the run finished at 10:10, but its data is as old as 10:00.
    expect(result).toMatchObject({ kind: "succeeded", startedAt: START, readAt: START, finishedAt: new Date("2026-12-04T10:10:00Z") });
    expect(pickup.record().readAt).toEqual(START);
  });

  it("TS-F009-CONF-08 FR-010 before the first success the record has no readAt", () => {
    const { pickup } = world();
    expect(pickup.record().readAt).toBeUndefined();
  });

  it("TS-F009-CONF-01 FR-010 a failed group keeps the previous record whole (all or nothing, threat T-05)", async () => {
    const { directory, pickup, healthCalls } = world();
    directory.setMember(GROUP_A, ALICE);
    directory.setMember(GROUP_B, ALICE);
    await pickup.runNow();
    const before = pickup.record();
    directory.removeMember(GROUP_A, ALICE);
    directory.failingGroup = { groupId: GROUP_B, category: "unavailable" };
    const result = await pickup.runNow();
    expect(result).toMatchObject({ kind: "failed", category: "unavailable", groupsRead: 1 });
    expect(pickup.record()).toBe(before);
    expect([...pickup.record().entries.get(ALICE)!.groupIds]).toEqual([GROUP_A, GROUP_B]);
    expect(healthCalls).toContain("failure:unavailable");
  });

  it("TS-F009-HLT-01 FR-025 a success tells health the run's start, not its finish, and health is checked after each run", async () => {
    const { pickup, healthCalls } = world();
    await pickup.runNow();
    expect(healthCalls).toEqual([`success:${START.toISOString()}`, "check"]);
  });

  it("P-03 FR-010 an entry holds only the fields of data-model §1", async () => {
    const { directory, pickup } = world();
    directory.setMember(GROUP_A, ALICE);
    await pickup.runNow();
    expect(Object.keys(pickup.record()).sort()).toEqual(["entries", "readAt"]);
    expect(Object.keys(pickup.record().entries.get(ALICE)!).sort()).toEqual(["accountEnabled", "directoryObjectId", "groupIds", "groupSeenAt"]);
  });

  it("TS-F009-CONF-04 FR-004 a new membership's groupSeenAt is the finish of the run that first saw it, and stays", async () => {
    const { directory, pickup } = world();
    directory.setMember(GROUP_A, ALICE);
    await pickup.runNow();
    directory.setMember(GROUP_B, ALICE);
    await pickup.runNow();
    const seen = pickup.record().entries.get(ALICE)!.groupSeenAt;
    expect(seen.get(GROUP_A)).toEqual(new Date("2026-12-04T10:10:00Z"));
    expect(seen.get(GROUP_B)).toEqual(new Date("2026-12-04T10:20:00Z"));
  });
});

describe("directory pick-up: access changes (FR-011)", () => {
  it("TS-F009-EVT-02 FR-011 the first read after start is a baseline: 0 changes", async () => {
    const { directory, pickup, recorded } = world();
    directory.setMember(GROUP_A, ALICE);
    const result = await pickup.runNow();
    expect(result).toMatchObject({ kind: "succeeded", changes: [] });
    expect(recorded.flatMap((r) => r.changes)).toEqual([]);
  });

  it("TS-F009-EVT-02 FR-011 a change removed and added back between reads gives 0 changes", async () => {
    const { directory, pickup, recorded } = world();
    directory.setMember(GROUP_A, ALICE);
    await pickup.runNow();
    directory.removeMember(GROUP_A, ALICE);
    directory.setMember(GROUP_A, ALICE);
    await pickup.runNow();
    expect(recorded.flatMap((r) => r.changes)).toEqual([]);
  });

  it("TS-F009-EVT-01 FR-011 a change seen at the next read is recorded once, with the run's start as an on-demand slot", async () => {
    const { directory, pickup, recorded } = world();
    directory.setMember(GROUP_A, ALICE);
    await pickup.runNow();
    directory.setMember(GROUP_B, ALICE);
    await pickup.runNow();
    const changes = recorded.flatMap((r) => r.changes);
    expect(changes.map((c) => [c.directoryObjectId, c.kind, c.groupId])).toEqual([[ALICE, "group_added", GROUP_B]]);
    expect(recorded.at(-1)!.readSlot).toEqual(new Date("2026-12-04T10:10:00Z"));
  });

  it("P-01 FR-011 a log line holds counts and categories only, never a directory object id", async () => {
    const { directory, pickup, log } = world();
    directory.setMember(GROUP_A, ALICE);
    await pickup.runNow();
    directory.failingGroup = { groupId: GROUP_A, category: "throttled" };
    await pickup.runNow();
    const text = JSON.stringify(log);
    expect(text).not.toContain(ALICE);
    expect(text).not.toContain(GROUP_A);
    expect(log).toEqual([
      { event: "directory_pickup.succeeded", groupsRead: 2, usersSeen: 1, changes: 0, disabledKept: 0 },
      { event: "directory_pickup.failed", groupsRead: 0, category: "throttled" },
    ]);
  });
});

describe("directory pick-up: users who left every group (FR-003, data-model §1)", () => {
  async function afterBaselineWith(user: string) {
    const w = world();
    w.directory.setMember(GROUP_A, user);
    await w.pickup.runNow();
    w.directory.accountCalls = [];
    return w;
  }

  it("TS-F009-CONF-09 FR-003 a user disabled and removed from every group gets one account read and is kept disabled with no group", async () => {
    const { directory, pickup } = await afterBaselineWith(ALICE);
    directory.removeMember(GROUP_A, ALICE);
    directory.accounts.set(ALICE, { objectId: ALICE, accountEnabled: false });
    const result = await pickup.runNow();
    expect(directory.accountCalls).toEqual([ALICE]);
    expect(result).toMatchObject({ kind: "succeeded", disabledKept: 1 });
    const kept = pickup.record().entries.get(ALICE)!;
    expect(kept.accountEnabled).toBe(false);
    expect([...kept.groupIds]).toEqual([]);
  });

  it("TS-F009-CONF-09 FR-002 a user removed from every group but still enabled is dropped", async () => {
    const { directory, pickup } = await afterBaselineWith(ALICE);
    directory.removeMember(GROUP_A, ALICE);
    await pickup.runNow();
    expect(directory.accountCalls).toEqual([ALICE]);
    expect(pickup.record().entries.has(ALICE)).toBe(false);
  });

  it("TS-F009-CONF-09 FR-002 a user who no longer exists (404) is dropped", async () => {
    const { directory, pickup } = await afterBaselineWith(ALICE);
    directory.removeMember(GROUP_A, ALICE);
    directory.accounts.delete(ALICE);
    const result = await pickup.runNow();
    expect(result.kind).toBe("succeeded");
    expect(pickup.record().entries.has(ALICE)).toBe(false);
  });

  it("TS-F009-CONF-09 FR-010 an account read that fails after its retries fails the run and keeps the record", async () => {
    const { directory, pickup } = await afterBaselineWith(ALICE);
    const before = pickup.record();
    directory.removeMember(GROUP_A, ALICE);
    directory.accountFailure = "unavailable";
    const result = await pickup.runNow();
    expect(result).toMatchObject({ kind: "failed", category: "unavailable" });
    expect(pickup.record()).toBe(before);
  });

  it("TS-F009-CONF-09 FR-003 no account read for a user still in a group, nor for a kept disabled entry", async () => {
    const { directory, pickup } = await afterBaselineWith(ALICE);
    directory.setMember(GROUP_A, BRUNO);
    directory.removeMember(GROUP_A, ALICE);
    directory.accounts.set(ALICE, { objectId: ALICE, accountEnabled: false });
    await pickup.runNow();
    directory.accountCalls = [];
    await pickup.runNow();
    expect(directory.accountCalls).toEqual([]);
    expect(pickup.record().entries.get(ALICE)!.accountEnabled).toBe(false);
  });
});
