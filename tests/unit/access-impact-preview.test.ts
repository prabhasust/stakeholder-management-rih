// T062 (T-IMP-01, T-IMP-02 unit parts; R-12, DEC-F006-12; FR-012): the impact preview of a settings change returns
// four totals and nothing else. With no user list (production) both user totals are null and the record totals are
// still given. The per-cell counts it was given never appear in the result.
import { describe, expect, it } from "vitest";
import { previewSettingsImpact, type AccessSettings, type HubGroupScope } from "../../packages/access-model";
import { GROUP, validSettingRows } from "../support/access-settings-fixtures";

const current = validSettingRows() as unknown as AccessSettings;
/** The retail-facing team is moved to the network scope. */
const teamMoved: AccessSettings = {
  ...current,
  "identity.hubGroupScopes": current["identity.hubGroupScopes"].map((entry): HubGroupScope =>
    entry.groupId === GROUP.retailTeam ? { ...entry, scope: "network" } : entry),
};

const users = [
  { groupIds: [GROUP.engagers, GROUP.retailTeam, GROUP.retailGeneral] }, // loses retail-facing general
  { groupIds: [GROUP.engagers, GROUP.retailTeam, GROUP.networkSensitive] }, // gains network general and sensitive
  { groupIds: [GROUP.engagers, GROUP.networkTeam, GROUP.networkGeneral] }, // unchanged
];

// Distinct numbers, so a per-cell count in the result would be visible.
const recordCounts = [
  { scope: "network", sensitivity: "general", count: 1009 },
  { scope: "network", sensitivity: "sensitive", count: 2003 },
  { scope: "retail-facing", sensitivity: "general", count: 4001 },
  { scope: "retail-facing", sensitivity: "sensitive", count: 6007 },
  { scope: "hub-wide", sensitivity: "general", count: 999 },
] as const;

describe("T-IMP-01 the four totals (R-12)", () => {
  it("fr_012 a team moved to the other scope gives the expected totals", () => {
    expect(previewSettingsImpact(current, teamMoved, users, recordCounts)).toEqual({
      usersGainingAccess: 1, usersLosingAccess: 1, recordsBecomingVisible: 1009 + 2003, recordsBecomingHidden: 4001 + 6007,
    });
  });

  it("fr_012 the same settings change nothing", () => {
    expect(previewSettingsImpact(current, current, users, recordCounts)).toEqual({
      usersGainingAccess: 0, usersLosingAccess: 0, recordsBecomingVisible: 0, recordsBecomingHidden: 0,
    });
  });

  it("fr_012 a role taken from a group hides every cell that group opened, hub-wide included", () => {
    const roleRemoved: AccessSettings = {
      ...current,
      "identity.hubGroupRoles": current["identity.hubGroupRoles"].map((entry) => entry.groupId === GROUP.engagers ? { ...entry, roles: [] } : entry),
    };
    const result = previewSettingsImpact(current, roleRemoved, users, recordCounts);
    expect(result.usersLosingAccess).toBe(3);
    expect(result.recordsBecomingHidden).toBe(1009 + 2003 + 4001 + 6007 + 999);
  });

  it("fr_012 the result holds the four totals and nothing else, and no per-cell count", () => {
    const result = previewSettingsImpact(current, teamMoved, users, recordCounts);
    expect(Object.keys(result).sort()).toEqual(["recordsBecomingHidden", "recordsBecomingVisible", "usersGainingAccess", "usersLosingAccess"]);
    const text = JSON.stringify(result);
    for (const cell of recordCounts) expect(text).not.toContain(String(cell.count));
  });
});

describe("T-IMP-02 production: no user list (DEC-F006-12)", () => {
  it("fr_032 both user totals are null and the record totals are still given", () => {
    expect(previewSettingsImpact(current, teamMoved, null, recordCounts)).toEqual({
      usersGainingAccess: null, usersLosingAccess: null, recordsBecomingVisible: 1009 + 2003, recordsBecomingHidden: 4001 + 6007,
    });
  });
});
