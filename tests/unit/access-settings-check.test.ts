// T007 (T-FC-01, T-SET-03, T-SET-07 unit parts; AM-08, R-09; FR-009, FR-010, FR-012, FR-028): the seven access
// setting rows are complete only when all seven exist and validate, every (scope, level) has exactly one owning
// team, every opinion field is hidden and some group is mapped to hub_administrator. Otherwise they are unusable.
import { describe, expect, it } from "vitest";
import { checkSettings } from "../../packages/access-model";
import { GROUP, validSettingRows } from "../support/access-settings-fixtures";

function withRow(key: string, value: unknown): Record<string, unknown> {
  return { ...validSettingRows(), [key]: value };
}

function withoutRow(key: string): Record<string, unknown> {
  const rows = validSettingRows();
  delete rows[key];
  return rows;
}

describe("T-FC-01 complete settings (AM-08)", () => {
  it("fr_012 seven valid rows give complete", () => {
    expect(checkSettings(validSettingRows()).kind).toBe("complete");
  });
});

describe("T-SET-03 unusable settings name the key and the problem (AM-08, FR-028)", () => {
  it("fr_028 a missing row is missing", () => {
    expect(checkSettings(withoutRow("access.columnProfileRoles"))).toEqual({
      kind: "unusable", problems: [{ key: "access.columnProfileRoles", problem: "missing" }],
    });
  });

  it("fr_028 a value that fails access-settings.schema.json is invalid", () => {
    expect(checkSettings(withRow("access.ringFencedScopes", ["hub-wide"]))).toEqual({
      kind: "unusable", problems: [{ key: "access.ringFencedScopes", problem: "invalid" }],
    });
  });

  it("fr_009 a (scope, level) pair with no owning-team group is an owning-team gap", () => {
    const clearances = (validSettingRows()["identity.hubGroupClearances"] as Array<{ groupId: string }>)
      .filter((entry) => entry.groupId !== GROUP.retailSensitive);
    expect(checkSettings(withRow("identity.hubGroupClearances", clearances))).toEqual({
      kind: "unusable", problems: [{ key: "identity.hubGroupClearances", problem: "owning-team-gap" }],
    });
  });

  it("fr_009 a (scope, level) pair with two owning-team groups is an owning-team gap", () => {
    const clearances = [
      ...(validSettingRows()["identity.hubGroupClearances"] as unknown[]),
      { groupId: GROUP.networkTeam, scope: "network", level: "general" },
    ];
    expect(checkSettings(withRow("identity.hubGroupClearances", clearances))).toEqual({
      kind: "unusable", problems: [{ key: "identity.hubGroupClearances", problem: "owning-team-gap" }],
    });
  });

  it("fr_010 an opinion field of packages/canonical-model missing from access.hiddenFields is refused", () => {
    const hidden = (validSettingRows()["access.hiddenFields"] as string[]).filter((field) => field !== "assessment.comment");
    expect(checkSettings(withRow("access.hiddenFields", hidden))).toEqual({
      kind: "unusable", problems: [{ key: "access.hiddenFields", problem: "opinion-field-not-hidden" }],
    });
  });

  it("fr_012 a hidden-field list may add fields beyond the opinion fields", () => {
    const hidden = [...(validSettingRows()["access.hiddenFields"] as string[]), "interaction.summary"];
    expect(checkSettings(withRow("access.hiddenFields", hidden)).kind).toBe("complete");
  });

  it("fr_012 no group mapped to hub_administrator is refused (T-SET-07)", () => {
    const roles = (validSettingRows()["identity.hubGroupRoles"] as Array<{ groupId: string }>)
      .filter((entry) => entry.groupId !== GROUP.administrators);
    expect(checkSettings(withRow("identity.hubGroupRoles", roles))).toEqual({
      kind: "unusable", problems: [{ key: "identity.hubGroupRoles", problem: "no-administrator-mapping" }],
    });
  });

  it("fr_028 every problem is named, not only the first", () => {
    const read = checkSettings({ ...withoutRow("access.sensitivityLevels"), "access.ringFencedScopes": "retail-facing" });
    expect(read).toEqual({
      kind: "unusable",
      problems: [
        { key: "access.ringFencedScopes", problem: "invalid" },
        { key: "access.sensitivityLevels", problem: "missing" },
      ],
    });
  });
});
