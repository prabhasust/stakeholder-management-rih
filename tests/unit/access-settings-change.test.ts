// T060 (T-SET-05, T-SET-08, T-FC-03, T-FC-04 unit parts; AM-08, AM-09, AM-16; FR-012, FR-028, FR-031, NFR-RF-02):
// who may change an access setting, and which changes are refused. Normal mode: only a hub administrator, never an
// incomplete result, never a change that widens the acting administrator's own access. Repair mode: restore the last
// valid version, or map the repair group to hub_administrator, and nothing else.
import { describe, expect, it } from "vitest";
import {
  accessOf, checkSettings, decideSettingsChange, type HubGroupRole, type SettingsRead,
} from "../../packages/access-model";
import { GROUP, OPINION_FIELDS, validSettingRows } from "../support/access-settings-fixtures";

const ADMIN_ID = "00000000-0000-4000-8000-00000000d001";
const REPAIR_GROUP = "00000000-0000-4000-8000-00000000e001";
/** A hub administrator who is also an engager in the network team, cleared to general there. */
const ADMIN_GROUPS = [GROUP.administrators, GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral];

function readOf(rows: Record<string, unknown>): SettingsRead {
  return checkSettings(rows);
}

function decide(rows: Record<string, unknown>, key: string, value: unknown, groups: readonly string[] = ADMIN_GROUPS) {
  const current = readOf(rows);
  return decideSettingsChange(accessOf(groups, current, ADMIN_ID), groups, current, key, value, "normal");
}

function rolesWith(...extra: HubGroupRole[]): HubGroupRole[] {
  return [...(validSettingRows()["identity.hubGroupRoles"] as HubGroupRole[]), ...extra];
}

describe("T-SET-05 normal mode: only a hub administrator, never an incomplete result (AM-08)", () => {
  it("fr_012 a hub administrator changing groups outside their token is allowed", () => {
    const value = rolesWith({ groupId: "00000000-0000-4000-8000-00000000a009", roles: ["approver"] });
    expect(decide(validSettingRows(), "identity.hubGroupRoles", value)).toEqual({ allowed: true, receipt: "action" });
  });

  it("fr_012 a user without hub_administrator is refused with receipt action", () => {
    const groups = [GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral];
    expect(decide(validSettingRows(), "access.ringFencedScopes", ["network", "retail-facing"], groups))
      .toMatchObject({ allowed: false, reason: "action_not_allowed", receipt: "action" });
  });

  it("fr_002 a user with no role is refused with receipt role", () => {
    expect(decide(validSettingRows(), "access.ringFencedScopes", ["network"], ["00000000-0000-4000-8000-00000000ffff"]))
      .toMatchObject({ allowed: false, reason: "no_role", receipt: "role" });
  });

  it("fr_012 an owning-team gap is refused as incomplete naming the field", () => {
    const value = (validSettingRows()["identity.hubGroupClearances"] as unknown[]).slice(1);
    expect(decide(validSettingRows(), "identity.hubGroupClearances", value))
      .toEqual({ allowed: false, reason: "incomplete", field: "identity.hubGroupClearances" });
  });

  it("fr_012 an opinion field no longer hidden is refused as incomplete naming the field", () => {
    expect(decide(validSettingRows(), "access.hiddenFields", OPINION_FIELDS.slice(1)))
      .toEqual({ allowed: false, reason: "incomplete", field: "access.hiddenFields" });
  });

  it("fr_012 no group left mapped to hub_administrator is refused as incomplete (CHK025)", () => {
    const value = (validSettingRows()["identity.hubGroupRoles"] as HubGroupRole[]).filter((entry) => entry.groupId !== GROUP.administrators);
    // The administrator also loses their own role, but the incomplete result is named first.
    expect(decide(validSettingRows(), "identity.hubGroupRoles", value))
      .toEqual({ allowed: false, reason: "incomplete", field: "identity.hubGroupRoles" });
  });

  it("fr_012 a value that does not fit the schema is refused as incomplete naming the field", () => {
    expect(decide(validSettingRows(), "access.ringFencedScopes", ["hub-wide"]))
      .toEqual({ allowed: false, reason: "incomplete", field: "access.ringFencedScopes" });
  });

  it("fr_012 a key that is not one of the seven is refused as incomplete naming it", () => {
    expect(decide(validSettingRows(), "access.somethingElse", []))
      .toEqual({ allowed: false, reason: "incomplete", field: "access.somethingElse" });
  });

  it("fr_028 in normal mode, unusable current settings refuse every change (AM-10: only repair is open)", () => {
    const rows = validSettingRows();
    delete rows["access.sensitivityLevels"];
    const current = readOf(rows);
    expect(decideSettingsChange(accessOf(ADMIN_GROUPS, current, ADMIN_ID), ADMIN_GROUPS, current, "access.sensitivityLevels",
      ["general", "sensitive", "restricted"], "normal")).toMatchObject({ allowed: false, reason: "settings_unusable", receipt: "role" });
  });
});

describe("T-SET-08 normal mode: no self-grant (AM-09, FR-031)", () => {
  it("fr_031 giving a group in the token a new role is refused", () => {
    const value = (validSettingRows()["identity.hubGroupRoles"] as HubGroupRole[])
      .map((entry) => (entry.groupId === GROUP.engagers ? { ...entry, roles: ["engager", "approver"] } : entry));
    expect(decide(validSettingRows(), "identity.hubGroupRoles", value)).toMatchObject({ allowed: false, reason: "self_grant_refused", receipt: "action" });
  });

  it("fr_031 giving a group in the token a new scope is refused", () => {
    const value = [...(validSettingRows()["identity.hubGroupScopes"] as unknown[]), { groupId: GROUP.engagers, scope: "retail-facing" }];
    expect(decide(validSettingRows(), "identity.hubGroupScopes", value)).toMatchObject({ allowed: false, reason: "self_grant_refused" });
  });

  it("fr_031 raising the clearance a group in the token gives is refused", () => {
    // The network general group now clears for sensitive; the sensitive group takes general, so no owning-team gap.
    const value = (validSettingRows()["identity.hubGroupClearances"] as { groupId: string; scope: string; level: string }[])
      .map((entry) => entry.groupId === GROUP.networkGeneral ? { ...entry, level: "sensitive" }
        : entry.groupId === GROUP.networkSensitive ? { ...entry, level: "general" } : entry);
    expect(decide(validSettingRows(), "identity.hubGroupClearances", value)).toMatchObject({ allowed: false, reason: "self_grant_refused" });
  });

  it("fr_031 giving the column profile to a role the administrator holds is refused", () => {
    const rows = { ...validSettingRows(), "access.columnProfileRoles": ["relationship_owner", "se_lead"] };
    expect(decide(rows, "access.columnProfileRoles", ["relationship_owner", "se_lead", "engager"])).toMatchObject({ allowed: false, reason: "self_grant_refused" });
  });

  it("fr_031 giving the column profile to a role the administrator does not hold is allowed", () => {
    const rows = { ...validSettingRows(), "access.columnProfileRoles": ["relationship_owner"] };
    expect(decide(rows, "access.columnProfileRoles", ["relationship_owner", "se_lead"])).toEqual({ allowed: true, receipt: "action" });
  });

  it("fr_031 removing a hidden field the administrator sees through another role is refused (CHK031)", () => {
    const rows = {
      ...validSettingRows(), "access.columnProfileRoles": ["relationship_owner"],
      "access.hiddenFields": [...OPINION_FIELDS, "interaction.subject"],
    };
    expect(decide(rows, "access.hiddenFields", [...OPINION_FIELDS])).toMatchObject({ allowed: false, reason: "self_grant_refused" });
  });

  it("fr_031 removing a ring-fenced scope the administrator holds through another role is refused (CHK031)", () => {
    const rows = { ...validSettingRows(), "access.ringFencedScopes": ["network", "retail-facing"] };
    expect(decide(rows, "access.ringFencedScopes", ["retail-facing"])).toMatchObject({ allowed: false, reason: "self_grant_refused" });
  });

  it("fr_031 removing a ring-fenced scope the administrator does not hold is allowed", () => {
    expect(decide(validSettingRows(), "access.ringFencedScopes", [])).toEqual({ allowed: true, receipt: "action" });
  });
});

describe("T-FC-03, T-FC-04 repair mode (AM-16, G3 decision 2)", () => {
  function unusable(): SettingsRead {
    const rows = validSettingRows();
    delete rows["identity.hubGroupRoles"];
    return readOf(rows);
  }
  const repairGroups = [REPAIR_GROUP];
  const noAccess = accessOf(repairGroups, unusable(), ADMIN_ID);

  function repair(key: string, value: unknown, lastValid: Record<string, unknown> | undefined = validSettingRows(), current = unusable()) {
    return decideSettingsChange(noAccess, repairGroups, current, key, value, "repair", lastValid, REPAIR_GROUP);
  }

  it("fr_028 restoring the last valid version of a row is allowed", () => {
    expect(repair("identity.hubGroupRoles", validSettingRows()["identity.hubGroupRoles"])).toEqual({ allowed: true, receipt: "action" });
  });

  it("fr_028 restoring is refused when that version maps no group to hub_administrator", () => {
    const lastValid = validSettingRows();
    lastValid["identity.hubGroupRoles"] = (lastValid["identity.hubGroupRoles"] as HubGroupRole[]).filter((entry) => entry.groupId !== GROUP.administrators);
    expect(repair("identity.hubGroupRoles", lastValid["identity.hubGroupRoles"], lastValid))
      .toEqual({ allowed: false, reason: "incomplete", field: "identity.hubGroupRoles" });
  });

  it("fr_028 restoring with no last valid version is refused", () => {
    expect(decideSettingsChange(noAccess, repairGroups, unusable(), "identity.hubGroupRoles",
      validSettingRows()["identity.hubGroupRoles"], "repair", undefined, REPAIR_GROUP)).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });

  it("fr_028 mapping the repair group to hub_administrator and nothing else is allowed", () => {
    expect(repair("identity.hubGroupRoles", [{ groupId: REPAIR_GROUP, roles: ["hub_administrator"] }])).toEqual({ allowed: true, receipt: "action" });
  });

  it("fr_031 mapping the repair group to more than hub_administrator is refused as a self-grant", () => {
    expect(repair("identity.hubGroupRoles", [{ groupId: REPAIR_GROUP, roles: ["hub_administrator", "se_lead"] }]))
      .toMatchObject({ allowed: false, reason: "self_grant_refused", receipt: "action" });
  });

  it("fr_031 mapping another group, or the repair group with other rows, is refused", () => {
    expect(repair("identity.hubGroupRoles", [{ groupId: GROUP.engagers, roles: ["hub_administrator"] }]))
      .toMatchObject({ allowed: false, reason: "action_not_allowed" });
    expect(repair("identity.hubGroupRoles", [{ groupId: REPAIR_GROUP, roles: ["hub_administrator"] }, { groupId: GROUP.engagers, roles: ["engager"] }]))
      .toMatchObject({ allowed: false });
  });

  it("fr_028 any other change in repair mode is refused", () => {
    expect(repair("access.ringFencedScopes", ["network"])).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });

  it("fr_028 with no repair group in the profile, mapping is refused (fail closed)", () => {
    const current = unusable();
    expect(decideSettingsChange(noAccess, repairGroups, current, "identity.hubGroupRoles",
      [{ groupId: REPAIR_GROUP, roles: ["hub_administrator"] }], "repair", validSettingRows())).toMatchObject({ allowed: false });
  });

  it("fr_028 a token without the repair group is refused", () => {
    expect(decideSettingsChange(noAccess, [GROUP.engagers], unusable(), "identity.hubGroupRoles",
      validSettingRows()["identity.hubGroupRoles"], "repair", validSettingRows(), REPAIR_GROUP)).toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });

  it("fr_028 repair mode with complete settings is refused: repair is only for unusable settings", () => {
    expect(repair("identity.hubGroupRoles", validSettingRows()["identity.hubGroupRoles"], validSettingRows(), readOf(validSettingRows())))
      .toMatchObject({ allowed: false, reason: "action_not_allowed" });
  });
});
