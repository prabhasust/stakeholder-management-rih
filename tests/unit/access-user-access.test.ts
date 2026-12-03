// T008 (T-TOK-02 and T-FC-01 unit parts; data-model section 6; FR-001, FR-002, FR-010, FR-028, FR-032, NFR-SEC-A04):
// a user's effective access comes only from the token's groups and the settings, and is worked out per request.
import { describe, expect, it } from "vitest";
import { accessOf, checkSettings, rolesOfGroups, type HubGroupRole, type SettingsRead } from "../../packages/access-model";
import { GROUP, OPINION_FIELDS, validSettingRows } from "../support/access-settings-fixtures";

const USER_ID = "00000000-0000-4000-8000-00000000d001";

function completeSettings(): SettingsRead {
  return checkSettings(validSettingRows());
}

function hubGroupRoles(): HubGroupRole[] {
  return validSettingRows()["identity.hubGroupRoles"] as HubGroupRole[];
}

// The access model's own function over the access settings. F-010's rolesHeldBy (services/bff/src/auth/hub-roles.ts)
// reads the profile's mapping and keeps its own tests (pr feedback 1 item B).
describe("rolesOfGroups: the role identifiers the token's groups give (FR-001, FR-032)", () => {
  it("fr_001 roles are the union of every mapped group in the token", () => {
    expect(rolesOfGroups([GROUP.engagers, GROUP.leads], hubGroupRoles()).sort()).toEqual(["engager", "se_lead"]);
  });

  it("fr_001 a group mapped to no role adds none", () => {
    expect(rolesOfGroups([GROUP.boardReaders], hubGroupRoles())).toEqual([]);
  });

  it("fr_032 a group the settings do not name adds none", () => {
    expect(rolesOfGroups(["00000000-0000-4000-8000-00000000ffff"], hubGroupRoles())).toEqual([]);
  });

  it("fr_001 a role held through two groups is listed once", () => {
    const roles: HubGroupRole[] = [...hubGroupRoles(), { groupId: GROUP.networkTeam, roles: ["engager"] }];
    expect(rolesOfGroups([GROUP.engagers, GROUP.networkTeam], roles)).toEqual(["engager"]);
  });
});

describe("T-TOK-02 accessOf: roles, scopes and clearance from the token's groups only (data-model section 6)", () => {
  it("fr_032 an engager in the network team, cleared sensitive", () => {
    const user = accessOf([GROUP.engagers, GROUP.networkTeam, GROUP.networkSensitive], completeSettings(), USER_ID);
    expect(user).toEqual({
      hubUserId: USER_ID,
      roles: ["engager"],
      scopes: ["network"],
      clearance: { network: "sensitive" },
      holdsColumnProfile: true,
      hubWideClearance: "sensitive",
      hiddenFields: [],
    });
  });

  it("fr_009 clearance per scope is the highest level the token's groups give", () => {
    const user = accessOf([GROUP.leads, GROUP.networkTeam, GROUP.networkGeneral, GROUP.networkRestricted], completeSettings(), USER_ID);
    expect(user.clearance).toEqual({ network: "restricted" });
  });

  it("fr_009 two team scopes each keep their own clearance; hub-wide clearance is the highest of them", () => {
    const user = accessOf(
      [GROUP.leads, GROUP.networkTeam, GROUP.retailTeam, GROUP.networkGeneral, GROUP.retailRestricted], completeSettings(), USER_ID,
    );
    expect(user.scopes).toEqual(["network", "retail-facing"]);
    expect(user.clearance).toEqual({ network: "general", "retail-facing": "restricted" });
    expect(user.hubWideClearance).toBe("restricted");
  });

  it("fr_010 a role outside access.columnProfileRoles holds no column profile and has every hidden field hidden", () => {
    const user = accessOf([GROUP.reviewers], completeSettings(), USER_ID);
    expect(user.holdsColumnProfile).toBe(false);
    expect(user.hiddenFields).toEqual(OPINION_FIELDS);
  });

  it("fr_009 a role holder with no team scope has hub-wide clearance general (DEC-F006-19)", () => {
    const user = accessOf([GROUP.administrators], completeSettings(), USER_ID);
    expect(user.scopes).toEqual([]);
    expect(user.clearance).toEqual({});
    expect(user.hubWideClearance).toBe("general");
  });
});

describe("T-TOK-02 AM-01: no groups claim gives no role (FR-002)", () => {
  it("fr_002 undefined groups give no role, no scope and no column profile", () => {
    const user = accessOf(undefined, completeSettings(), USER_ID);
    expect(user.roles).toEqual([]);
    expect(user.scopes).toEqual([]);
    expect(user.holdsColumnProfile).toBe(false);
    expect(user.hiddenFields).toEqual(OPINION_FIELDS);
  });
});

describe("T-FC-01 AM-10: unusable settings give no role and hide every opinion field (FR-028)", () => {
  it("fr_028 the same groups give no role, no scope and no column profile while the settings are unusable", () => {
    const unusable: SettingsRead = { kind: "unusable", problems: [{ key: "access.hiddenFields", problem: "missing" }] };
    const user = accessOf([GROUP.engagers, GROUP.networkTeam, GROUP.networkSensitive], unusable, USER_ID);
    expect(user.roles).toEqual([]);
    expect(user.scopes).toEqual([]);
    expect(user.clearance).toEqual({});
    expect(user.holdsColumnProfile).toBe(false);
    expect(user.hiddenFields).toEqual(OPINION_FIELDS);
  });
});

describe("NFR-SEC-A04 accessOf reads nothing but its arguments", () => {
  it("nfr_sec_a04 the same arguments give the same answer and the arguments are not changed", () => {
    const groups = Object.freeze([GROUP.engagers, GROUP.networkTeam, GROUP.networkSensitive]);
    const settings = completeSettings();
    const before = JSON.stringify(settings);
    expect(accessOf(groups, settings, USER_ID)).toEqual(accessOf(groups, settings, USER_ID));
    expect(JSON.stringify(settings)).toBe(before);
  });
});
