// F-034 T030 (T-AUSE-06, T-AUSE-07 unit parts; FR-021, FR-022, CR-09, CR-10, D-09, D-10, D-34-02): the rules of the usage marker with
// no store: who the pick-up marks (every enabled business-role holder, a leaver never), the pair rule (`opened` only after
// `held-business-role`), once per user per week per process, the cache cleared each week, and a failure that throws nothing and
// writes one diagnostic with no user id. Written before the marker exists (T031), so it fails first. Synthetic data only.
import { describe, expect, it, vi } from "vitest";
import { businessRoleHoldersOf, createUsageMarker } from "../../services/bff/src/admin/usage-marks";
import type { MembershipEntry, MembershipRecord } from "../../services/bff/src/directory-access/membership-record";
import type { UsageMark } from "../../connectors/record-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";

const ENGAGER_GROUP = "group-engager";
const ADMIN_GROUP = "group-admin";
const MAPPING = [{ groupId: ENGAGER_GROUP, roles: ["engager" as const] }, { groupId: ADMIN_GROUP, roles: ["hub_administrator" as const] }];

const entry = (id: string, groups: string[], accountEnabled = true): MembershipEntry => ({
  directoryObjectId: id, accountEnabled, groupIds: new Set(groups), groupSeenAt: new Map(),
});
const recordOf = (...entries: MembershipEntry[]): MembershipRecord => ({ readAt: new Date("2026-12-01T00:00:00Z"), entries: new Map(entries.map((one) => [one.directoryObjectId, one])) });

const success: ConnectorResult<{ id: string }> = { status: "success", operation: "markWeeklyActivity", value: { id: "x" }, durationMilliseconds: 1, retryCount: 0 };
const failure: ConnectorResult<{ id: string }> = { status: "failure", operation: "markWeeklyActivity", error: { category: "unavailable", retryable: true }, durationMilliseconds: 1, retryCount: 0 };

describe("T-AUSE-07 who the pick-up marks", () => {
  it("fr_021 every enabled business-role holder, and not an administrator-only account, a leaver or an account with no hub group", () => {
    const record = recordOf(
      entry("00000000-0000-5000-8000-000000000001", [ENGAGER_GROUP]),
      entry("00000000-0000-5000-8000-000000000002", [ADMIN_GROUP]),
      entry("00000000-0000-5000-8000-000000000003", [ENGAGER_GROUP], false),
      entry("00000000-0000-5000-8000-000000000004", []),
      entry("00000000-0000-5000-8000-000000000005", [ENGAGER_GROUP, ADMIN_GROUP]),
      entry("00000000-0000-5000-8000-000000000006", ["some-other-group"]),
    );
    expect(businessRoleHoldersOf(record.entries.values(), MAPPING).sort()).toEqual(["00000000-0000-5000-8000-000000000001", "00000000-0000-5000-8000-000000000005"]);
  });

  it("us5_s3 a leaver is marked in the weeks held and not after: a record that no longer holds them gives no mark", () => {
    const held = recordOf(entry("00000000-0000-5000-8000-000000000001", [ENGAGER_GROUP]));
    const left = recordOf(entry("00000000-0000-5000-8000-000000000001", [ENGAGER_GROUP], false));
    expect(businessRoleHoldersOf(held.entries.values(), MAPPING)).toHaveLength(1);
    expect(businessRoleHoldersOf(left.entries.values(), MAPPING)).toEqual([]);
    expect(businessRoleHoldersOf(recordOf().entries.values(), MAPPING)).toEqual([]);
  });
});

describe("T-AUSE-06 the marker", () => {
  const user = "00000000-0000-5000-8000-000000000001";
  const clockAt = (iso: string) => { const clock = { at: new Date(iso) }; return { clock, now: () => clock.at }; };

  it("fr_021 marks held-business-role and then opened, for the Monday of the week in Canberra time, once per week", async () => {
    const mark = vi.fn(async (_mark: UsageMark) => success);
    const { now } = clockAt("2026-12-03T05:00:00Z");
    const marker = createUsageMarker({ mark, now, writeDiagnosticLine: () => undefined });
    await marker.markOpened(user);
    await marker.markOpened(user);
    expect(mark.mock.calls.map(([call]) => call)).toEqual([
      { weekStart: "2026-11-30", user, mark: "held-business-role" },
      { weekStart: "2026-11-30", user, mark: "opened" },
    ]);
  });

  it("p6 the week is the Canberra week: Sunday 23:30 Canberra time is still the old week, Monday 00:30 the new one", async () => {
    const mark = vi.fn(async (_mark: UsageMark) => success);
    const { clock, now } = clockAt("2026-12-06T12:30:00Z");
    const marker = createUsageMarker({ mark, now, writeDiagnosticLine: () => undefined });
    await marker.markOpened(user);
    clock.at = new Date("2026-12-06T13:30:00Z");
    await marker.markOpened(user);
    expect(mark.mock.calls.map(([call]) => call.weekStart)).toEqual(["2026-11-30", "2026-11-30", "2026-12-07", "2026-12-07"]);
  });

  it("fr_022 if held-business-role fails, opened is not tried, one diagnostic with no user id is written, nothing throws, and the next open tries again", async () => {
    const lines: string[] = [];
    const mark = vi.fn(async (_mark: UsageMark) => failure);
    const marker = createUsageMarker({ mark, now: () => new Date("2026-12-03T05:00:00Z"), writeDiagnosticLine: (line) => lines.push(line) });
    await expect(marker.markOpened(user)).resolves.toBeUndefined();
    expect(mark).toHaveBeenCalledTimes(1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("weekly_activity_unwritten");
    expect(lines[0]).not.toContain(user);
    await marker.markOpened(user);
    expect(mark).toHaveBeenCalledTimes(2);
  });

  it("p6 a store call that throws is a failure like any other", async () => {
    const lines: string[] = [];
    const marker = createUsageMarker({ mark: async () => { throw new Error(`boom ${user}`); }, now: () => new Date("2026-12-03T05:00:00Z"), writeDiagnosticLine: (line) => lines.push(line) });
    await expect(marker.markOpened(user)).resolves.toBeUndefined();
    expect(lines.join("\n")).toContain("weekly_activity_unwritten");
    expect(lines.join("\n")).not.toContain(user);
  });

  it("fr_021 markHolders writes held-business-role only, and one failure does not stop the others", async () => {
    const others = ["00000000-0000-5000-8000-000000000002", "00000000-0000-5000-8000-000000000003"];
    const mark = vi.fn(async (call: UsageMark) => (call.user === others[0] ? failure : success));
    const lines: string[] = [];
    const marker = createUsageMarker({ mark, now: () => new Date("2026-12-03T05:00:00Z"), writeDiagnosticLine: (line) => lines.push(line) });
    await marker.markHolders([user, ...others]);
    expect(mark.mock.calls.map(([call]) => `${call.user.slice(-1)}:${call.mark}`)).toEqual(["1:held-business-role", "2:held-business-role", "3:held-business-role"]);
    expect(lines).toHaveLength(1);
  });
});
