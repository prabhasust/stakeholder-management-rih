// T029 (TS-F009-CONF-01, CONF-08 at the decision; FR-001 to FR-004, FR-007, FR-010, FR-011, NFR-SEC-L01): the one seam.
// After the token is verified and its audience and guest checks pass, `decideAuthOutcome` asks `confirmMembership`.
// Its refusals become backend outcomes: 503 `membership_unconfirmed` (new beyond F-004's 401 | 403), 401
// `account_disabled` and 401 `token_predates_change`. Every later step sees the confirmed groups, not the token's.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decideAuthOutcome, type AuthOutcome, type MembershipSource } from "../../services/bff/src/auth/auth-decision";
import type { TokenVerifier, VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { parseEnvironmentProfile, type EnvironmentProfile } from "../../services/bff/src/config/environment-profile";
import type { MembershipEntry, MembershipRecord } from "../../services/bff/src/directory-access/membership-record";

const profile = (): EnvironmentProfile =>
  parseEnvironmentProfile(JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")));
const HUB_GROUP = profile().identity.hubGroupIds[0];
const NOT_A_HUB_GROUP = "0e5a1000-0000-5000-8000-0000000000c3";
const OID = "0e5a1000-0000-5000-8000-000000000101";
const NOW = new Date("2026-12-04T10:00:00.000Z");
const MAX_AGE_MINUTES = 60;
const minutesBefore = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

const claims = (change: Partial<VerifiedClaims> & { iat?: number } = {}): VerifiedClaims => ({
  oid: OID, tid: "tid-1", name: "Test User 01", preferred_username: "test.user01@evo-sim.example",
  scp: "access_as_user", acct: 0, groups: [HUB_GROUP], iat: Math.floor(minutesBefore(5).getTime() / 1000), ...change,
});

const verifierGiving = (verified: VerifiedClaims): TokenVerifier => ({
  inspect: () => ({ header: { kid: "MOCK-KEY-1", alg: "RS256" }, claims: {} }),
  verify: async () => verified,
  isReady: async () => true,
});

function entry(groupIds: string[], change: Partial<MembershipEntry> = {}): MembershipEntry {
  return {
    directoryObjectId: OID, accountEnabled: true, groupIds: new Set(groupIds),
    groupSeenAt: new Map(groupIds.map((groupId) => [groupId, minutesBefore(30)])), ...change,
  };
}

const membership = (record: MembershipRecord): MembershipSource => ({
  record: () => record, clock: { now: () => NOW }, maxAgeMinutes: MAX_AGE_MINUTES,
});
const readAt = (minutesAgo: number, entries: MembershipEntry[] = [entry([HUB_GROUP])]): MembershipRecord => ({
  readAt: minutesBefore(minutesAgo), entries: new Map(entries.map((item) => [item.directoryObjectId, item])),
});

const decide = (verified: VerifiedClaims, record: MembershipRecord): Promise<AuthOutcome> =>
  decideAuthOutcome("Bearer a.b.c", verifierGiving(verified), profile(), membership(record));
const refusal = (outcome: AuthOutcome) => (outcome.kind === "refused" ? { reason: outcome.reason, status: outcome.status } : outcome);

describe("TS-F009-CONF-01 and CONF-08: membership too old, or never read, is 503 (FR-010)", () => {
  it("TS-F009-CONF-08 FR-010 a record read 60 minutes ago or more confirms nobody: 503 membership_unconfirmed", async () => {
    expect(refusal(await decide(claims(), readAt(60)))).toEqual({ reason: "membership_unconfirmed", status: 503 });
  });

  it("TS-F009-CONF-08 FR-010 a record read 59 minutes 59 seconds ago still confirms", async () => {
    const record = { ...readAt(0), readAt: new Date(NOW.getTime() - (60 * 60_000 - 1000)) };
    expect((await decide(claims(), record)).kind).toBe("allowed");
  });

  it("TS-F009-CONF-01 FR-010 no successful read yet: 503 membership_unconfirmed", async () => {
    expect(refusal(await decide(claims(), { readAt: undefined, entries: new Map() }))).toEqual({ reason: "membership_unconfirmed", status: 503 });
  });
});

describe("TS-F009-CONF-02 to CONF-05: the directory, not the token, decides (FR-001 to FR-004)", () => {
  it("TS-F009-CONF-02 FR-003 a disabled account is 401 account_disabled, even with a valid token", async () => {
    expect(refusal(await decide(claims(), readAt(5, [entry([], { accountEnabled: false })])))).toEqual({ reason: "account_disabled", status: 401 });
  });

  it("TS-F009-CONF-03 FR-002 a user removed from the hub group is 403 no_hub_group, though the token still names it", async () => {
    expect(refusal(await decide(claims(), readAt(5, [entry([NOT_A_HUB_GROUP])])))).toEqual({ reason: "no_hub_group", status: 403 });
  });

  it("TS-F009-CONF-03 FR-002 a user the read did not see at all is 403 no_hub_group", async () => {
    expect(refusal(await decide(claims(), readAt(5, [])))).toEqual({ reason: "no_hub_group", status: 403 });
  });

  it("TS-F009-CONF-04 FR-004 a group read after the token was issued asks for a new token: 401 token_predates_change", async () => {
    const gained = entry([HUB_GROUP, NOT_A_HUB_GROUP], { groupSeenAt: new Map([[HUB_GROUP, minutesBefore(30)], [NOT_A_HUB_GROUP, minutesBefore(1)]]) });
    expect(refusal(await decide(claims(), readAt(1, [gained])))).toEqual({ reason: "token_predates_change", status: 401 });
  });

  it("TS-F009-CONF-07 FR-001 a token group the directory does not hold is dropped before the hub-group and role checks", async () => {
    const outcome = await decide(claims({ groups: [HUB_GROUP, NOT_A_HUB_GROUP] }), readAt(5, [entry([HUB_GROUP])]));
    expect(outcome.kind).toBe("allowed");
    if (outcome.kind === "allowed") expect(outcome.claims.groups).toEqual([HUB_GROUP]);
  });
});

describe("the order of the checks (port §3)", () => {
  it("FR-037 a guest is refused as a guest before membership is asked, even with no membership read", async () => {
    expect(refusal(await decide(claims({ acct: 1 }), { readAt: undefined, entries: new Map() }))).toEqual({ reason: "guest_account", status: 403 });
  });

  it("F-004 a token for another audience is refused before membership is asked", async () => {
    expect(refusal(await decide(claims({ scp: "other" }), { readAt: undefined, entries: new Map() }))).toEqual({ reason: "token_wrong_audience", status: 401 });
  });
});
