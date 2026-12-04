// T019 (FR-001, FR-004, FR-007, FR-010): the per-request membership rule, data-model §3 rules 1 to 5 in order.
// Pure: a record, the token's claims and the time in; a decision out. Synthetic ids only.
import { describe, expect, it } from "vitest";
import { confirmMembership } from "../../services/bff/src/directory-access/confirm-membership";
import type { MembershipEntry, MembershipRecord } from "../../services/bff/src/directory-access/membership-record";

const USER = "0e5a1000-0000-5000-8000-00000000f001";
const ENGAGER_GROUP = "0e5a1000-0000-5000-8000-00000000f0a1";
const APPROVER_GROUP = "0e5a1000-0000-5000-8000-00000000f0a2";
const NOT_READ_GROUP = "0e5a1000-0000-5000-8000-00000000f0ff";

const READ_AT = new Date("2026-12-04T10:00:00Z");
const SETTINGS = { membershipMaxAgeMinutes: 60 };
const MINUTE = 60_000;

/** Seconds since 1970, as the `iat` claim is written. */
const iatOf = (time: Date): number => Math.floor(time.getTime() / 1000);

function entry(groups: Record<string, Date>, accountEnabled = true): MembershipEntry {
  return {
    directoryObjectId: USER,
    accountEnabled,
    groupIds: new Set(Object.keys(groups)),
    groupSeenAt: new Map(Object.entries(groups)),
  };
}

function recordWith(userEntry: MembershipEntry | undefined, readAt: Date | undefined = READ_AT): MembershipRecord {
  return { readAt, entries: new Map(userEntry ? [[USER, userEntry]] : []) };
}

const EARLIER = new Date("2026-12-04T09:00:00Z");

describe("confirmMembership rule 1: the record must be younger than the maximum age (FR-010)", () => {
  const claims = { oid: USER, groups: [ENGAGER_GROUP], iat: iatOf(EARLIER) };
  const record = recordWith(entry({ [ENGAGER_GROUP]: EARLIER }));

  it("TS-F009-CONF-08 FR-010 refuses as identity_unavailable when no read has succeeded yet", () => {
    // Built directly: passing `undefined` to recordWith would take its default read time instead.
    const neverRead: MembershipRecord = { readAt: undefined, entries: new Map([[USER, entry({ [ENGAGER_GROUP]: EARLIER })]]) };
    expect(confirmMembership(claims, neverRead, READ_AT, SETTINGS))
      .toEqual({ kind: "refused", problem: "identity_unavailable", reason: "membership_unconfirmed" });
  });

  it("TS-F009-CONF-08 FR-010 confirms at 59:59 after the run start", () => {
    const now = new Date(READ_AT.getTime() + 60 * MINUTE - 1000);
    expect(confirmMembership(claims, record, now, SETTINGS)).toEqual({ kind: "confirmed", groups: [ENGAGER_GROUP] });
  });

  it("TS-F009-CONF-08 FR-010 refuses at exactly 60:00 after the run start", () => {
    const now = new Date(READ_AT.getTime() + 60 * MINUTE);
    expect(confirmMembership(claims, record, now, SETTINGS))
      .toEqual({ kind: "refused", problem: "identity_unavailable", reason: "membership_unconfirmed" });
  });
});

describe("confirmMembership rule 2: a disabled account is not signed in (FR-003)", () => {
  it("TS-F009-CONF-02 FR-003 refuses a disabled entry as not_signed_in / account_disabled, groups or not", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP], iat: iatOf(EARLIER) };
    for (const disabled of [entry({ [ENGAGER_GROUP]: EARLIER }, false), entry({}, false)]) {
      expect(confirmMembership(claims, recordWith(disabled), READ_AT, SETTINGS))
        .toEqual({ kind: "refused", problem: "not_signed_in", reason: "account_disabled" });
    }
  });

  it("TS-F009-CONF-02 FR-010 an old record is refused as unconfirmed before the disabled rule is asked", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP], iat: iatOf(EARLIER) };
    const now = new Date(READ_AT.getTime() + 61 * MINUTE);
    expect(confirmMembership(claims, recordWith(entry({}, false)), now, SETTINGS))
      .toMatchObject({ reason: "membership_unconfirmed" });
  });
});

describe("confirmMembership rule 3: the confirmed groups are the token's groups the record holds (FR-001)", () => {
  it("TS-F009-CONF-07 FR-001 a token group the pick-up does not read is not confirmed", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP, NOT_READ_GROUP], iat: iatOf(EARLIER) };
    expect(confirmMembership(claims, recordWith(entry({ [ENGAGER_GROUP]: EARLIER })), READ_AT, SETTINGS))
      .toEqual({ kind: "confirmed", groups: [ENGAGER_GROUP] });
  });

  it("TS-F009-CONF-03 FR-002 a user with no entry is confirmed with no groups (F-004 then refuses no_hub_group)", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP], iat: iatOf(EARLIER) };
    expect(confirmMembership(claims, recordWith(undefined), READ_AT, SETTINGS)).toEqual({ kind: "confirmed", groups: [] });
  });

  it("TS-F009-CONF-03 FR-002 a group removed in the directory is dropped from an old token's groups", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP, APPROVER_GROUP], iat: iatOf(EARLIER) };
    expect(confirmMembership(claims, recordWith(entry({ [ENGAGER_GROUP]: EARLIER })), READ_AT, SETTINGS))
      .toEqual({ kind: "confirmed", groups: [ENGAGER_GROUP] });
  });
});

describe("confirmMembership rule 4: a gain read after the token was issued asks for one new token (FR-004)", () => {
  const tokenIssuedAt = new Date("2026-12-04T09:30:00Z");
  const gainSeenAt = new Date("2026-12-04T09:45:00Z");

  it("TS-F009-CONF-04 FR-004 a gain whose groupSeenAt is after iat is refused as token_predates_change", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP], iat: iatOf(tokenIssuedAt) };
    const record = recordWith(entry({ [ENGAGER_GROUP]: EARLIER, [APPROVER_GROUP]: gainSeenAt }));
    expect(confirmMembership(claims, record, READ_AT, SETTINGS))
      .toEqual({ kind: "refused", problem: "not_signed_in", reason: "token_predates_change" });
  });

  it("TS-F009-CONF-05 FR-004 a token issued after the gain was read is not asked to refresh", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP], iat: iatOf(new Date("2026-12-04T09:50:00Z")) };
    const record = recordWith(entry({ [ENGAGER_GROUP]: EARLIER, [APPROVER_GROUP]: gainSeenAt }));
    expect(confirmMembership(claims, record, READ_AT, SETTINGS)).toEqual({ kind: "confirmed", groups: [ENGAGER_GROUP] });
  });

  it("TS-F009-CONF-06 FR-004 with no iat, gains are not granted and losses are still narrowed", () => {
    const claims = { oid: USER, groups: [ENGAGER_GROUP, NOT_READ_GROUP], iat: undefined };
    const record = recordWith(entry({ [ENGAGER_GROUP]: EARLIER, [APPROVER_GROUP]: gainSeenAt }));
    expect(confirmMembership(claims, record, READ_AT, SETTINGS)).toEqual({ kind: "confirmed", groups: [ENGAGER_GROUP] });
  });

  it("TS-F009-CONF-04 FR-004 a missing groups claim confirms no group and asks no refresh (F-004 refuses it 403)", () => {
    const claims = { oid: USER, groups: undefined, iat: iatOf(tokenIssuedAt) };
    const record = recordWith(entry({ [ENGAGER_GROUP]: gainSeenAt }));
    expect(confirmMembership(claims, record, READ_AT, SETTINGS)).toEqual({ kind: "confirmed", groups: [] });
  });
});
