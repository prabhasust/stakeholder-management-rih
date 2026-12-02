// FR-002: each role on the support list names the scopes and sensitivity levels it opens.
// A role that names none opens nothing, so a missing or wrong entry can never open more than was written.
import { describe, expect, it } from "vitest";
import { loadSecuritySettings, SecuritySettingsError } from "../../packages/security-domain/src/settings";

const base = {
  sensitivityLabels: [
    { id: "L-GEN", name: "General", level: "general" },
    { id: "L-SEN", name: "Sensitive", level: "sensitive" },
    { id: "L-RES", name: "Restricted", level: "restricted" },
  ],
  securityMonitorAddress: "http://127.0.0.1:3000/siem",
  privilegedAccessAddress: "http://127.0.0.1:3000/pam",
  auditLabelsAddress: "http://127.0.0.1:3000/m365",
};

function rolesOf(supportRoles: unknown) {
  return loadSecuritySettings({ ...base, supportRoles }).supportRoles;
}

describe("support roles name what they open (FR-002)", () => {
  it("reads the scopes and levels a role opens", () => {
    const [role] = rolesOf([{ roleId: "role-a", scopes: ["scope-1", "scope-2"], levels: ["general", "sensitive"] }]);
    expect(role).toEqual({ roleId: "role-a", scopes: ["scope-1", "scope-2"], levels: ["general", "sensitive"] });
  });

  it("a role that names none opens nothing", () => {
    const [role] = rolesOf([{ roleId: "role-a" }]);
    expect(role.scopes).toEqual([]);
    expect(role.levels).toEqual([]);
  });

  it("refuses a level that is not one of the three, naming the setting", () => {
    expect(() => rolesOf([{ roleId: "role-a", levels: ["top_secret"] }])).toThrow(SecuritySettingsError);
    try {
      rolesOf([{ roleId: "role-a", levels: ["top_secret"] }]);
    } catch (thrown) {
      expect((thrown as SecuritySettingsError).field).toBe("supportRoles[0].levels[0]");
    }
  });

  it("refuses scopes that are not a list of text", () => {
    expect(() => rolesOf([{ roleId: "role-a", scopes: "scope-1" }])).toThrow(SecuritySettingsError);
    expect(() => rolesOf([{ roleId: "role-a", scopes: [""] }])).toThrow(SecuritySettingsError);
  });
});
