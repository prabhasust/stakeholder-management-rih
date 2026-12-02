// Security settings for FR-002, FR-003, FR-004, FR-008, FR-013, FR-018, FR-024, NFR-DAT-01, NFR-SEC-D05 (TS-SET-01).
// FR-002 fail-closed (P-13): a missing limit or list loads, and the elevation rules then accept nothing.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadSecuritySettings, SecuritySettingsError } from "../../packages/security-domain/src/settings";
import { rawSimulationSettings } from "../support/simulation-settings";

const valid = {
  maxElevationMinutes: 240,
  supportRoles: [{ roleId: "placeholder-support-role-a" }, { roleId: "placeholder-support-role-b" }],
  approverGroupId: "placeholder-elevation-approvers",
  supportGroupId: "placeholder-ust-support",
  sensitivityLabels: [
    { id: "label-general", name: "General", level: "general" },
    { id: "label-sensitive", name: "Sensitive", level: "sensitive" },
    { id: "label-restricted", name: "Restricted", level: "restricted" },
  ],
  retentionLabels: [
    { id: "retention-a", displayName: "retention-placeholder-a" },
    { id: "retention-b", displayName: "retention-placeholder-b" },
  ],
  monthlyLabelCallCap: 250,
  securityMonitorAddress: "http://127.0.0.1:3000/v1/mock-runs/run-1/siem",
  privilegedAccessAddress: "http://127.0.0.1:3000/v1/mock-runs/run-2/pam",
  auditLabelsAddress: "http://127.0.0.1:3000/v1/mock-runs/run-3/m365",
};

function fieldRefused(raw: unknown): string {
  try {
    loadSecuritySettings(raw);
  } catch (error) {
    expect(error).toBeInstanceOf(SecuritySettingsError);
    return (error as SecuritySettingsError).field;
  }
  throw new Error("expected the settings to be refused");
}

describe("F-008 security settings", () => {
  it("FR-024: valid settings load with the defaults the plan names", () => {
    const settings = loadSecuritySettings(valid);

    expect(settings.maxElevationMinutes).toBe(240);
    expect(settings.supportRoles.map((role) => role.roleId)).toEqual(["placeholder-support-role-a", "placeholder-support-role-b"]);
    expect(settings.reconcileIntervalSeconds).toBe(30);
    expect(settings.modes).toEqual({ auditLabels: "simulated", securityMonitoring: "simulated", privilegedAccess: "simulated" });
  });

  it("FR-008 NFR-DAT-01: retention reads seven years when no value is given, and the value when one is", () => {
    expect(loadSecuritySettings(valid).elevationRetentionYears).toBe(7);
    expect(loadSecuritySettings({ ...valid, elevationRetentionYears: 10 }).elevationRetentionYears).toBe(10);
  });

  it("FR-013 NFR-SEC-D05: the export threshold defaults to 500 and is a setting", () => {
    expect(loadSecuritySettings(valid).exportAlertThresholdRows).toBe(500);
    expect(loadSecuritySettings({ ...valid, exportAlertThresholdRows: 1000 }).exportAlertThresholdRows).toBe(1000);
  });

  it("FR-018 decision 4: the sensitivity label list is the setting, and the level-to-label mapping is worked out from it", () => {
    const settings = loadSecuritySettings(valid);

    expect(settings.sensitivityLabels).toEqual(valid.sensitivityLabels);
    expect(settings.sensitivityLabelMapping).toEqual({ general: "label-general", sensitive: "label-sensitive", restricted: "label-restricted" });
  });

  it("FR-018 decision 4: the mapping is not a setting of its own, so a file that sets one is refused rather than held twice", () => {
    const withOwnMapping = { ...valid, sensitivityLabelMapping: { general: "x", sensitive: "y", restricted: "z" } };

    expect(fieldRefused(withOwnMapping)).toBe("sensitivityLabelMapping");
  });

  it("FR-018: a list that does not name exactly one label for each level is refused, naming the field", () => {
    expect(fieldRefused({ ...valid, sensitivityLabels: valid.sensitivityLabels.slice(0, 2) })).toBe("sensitivityLabels");
    expect(fieldRefused({ ...valid, sensitivityLabels: undefined })).toBe("sensitivityLabels");
    expect(fieldRefused({ ...valid, sensitivityLabels: [{ id: "a", name: "A", level: "secret" }, ...valid.sensitivityLabels] })).toBe("sensitivityLabels[0].level");
  });

  it("FR-020 decisions 4 and 5: the retention label list and the monthly call cap are settings; a record-declaring label is refused", () => {
    const settings = loadSecuritySettings(valid);

    expect(settings.retentionLabels.map((label) => label.displayName)).toEqual(["retention-placeholder-a", "retention-placeholder-b"]);
    expect(settings.monthlyLabelCallCap).toBe(250);
    expect(loadSecuritySettings({ ...valid, monthlyLabelCallCap: undefined }).monthlyLabelCallCap).toBe(1000);
    expect(fieldRefused({ ...valid, monthlyLabelCallCap: 0 })).toBe("monthlyLabelCallCap");
    expect(fieldRefused({ ...valid, retentionLabels: [{ id: "r", displayName: "r", declaresRecord: true }] })).toBe("retentionLabels[0].declaresRecord");
  });

  it("FR-002 P-13: no support role list and no maximum load as empty, so no request can be accepted", () => {
    const { supportRoles: _roles, maxElevationMinutes: _max, ...rest } = valid;

    const settings = loadSecuritySettings(rest);

    expect(settings.supportRoles).toEqual([]);
    expect(settings.maxElevationMinutes).toBeUndefined();
  });

  it("FR-003: no approver group loads as none, so no approval can give access", () => {
    const { approverGroupId: _group, ...rest } = valid;

    expect(loadSecuritySettings(rest).approverGroupId).toBeUndefined();
  });

  it("FR-004: a maximum that is not a positive whole number of minutes is refused, naming the field", () => {
    expect(fieldRefused({ ...valid, maxElevationMinutes: 0 })).toBe("maxElevationMinutes");
    expect(fieldRefused({ ...valid, maxElevationMinutes: 1.5 })).toBe("maxElevationMinutes");
    expect(fieldRefused({ ...valid, maxElevationMinutes: "240" })).toBe("maxElevationMinutes");
  });

  it("FR-002: a support role with no identifier is refused", () => {
    expect(fieldRefused({ ...valid, supportRoles: [{ roleId: "" }] })).toBe("supportRoles[0].roleId");
    expect(fieldRefused({ ...valid, supportRoles: "support" })).toBe("supportRoles");
  });

  it("FR-024: the monitoring and privileged-access addresses are required settings and must be addresses", () => {
    expect(fieldRefused({ ...valid, securityMonitorAddress: undefined })).toBe("securityMonitorAddress");
    expect(fieldRefused({ ...valid, privilegedAccessAddress: "not an address" })).toBe("privilegedAccessAddress");
    expect(fieldRefused({ ...valid, auditLabelsAddress: "" })).toBe("auditLabelsAddress");
  });

  it("FR-027: a live mode value is refused for each connector", () => {
    expect(fieldRefused({ ...valid, modes: { securityMonitoring: "live" } })).toBe("modes.securityMonitoring");
    expect(fieldRefused({ ...valid, modes: { privilegedAccess: "live" } })).toBe("modes.privilegedAccess");
    expect(fieldRefused({ ...valid, modes: { auditLabels: "live" } })).toBe("modes.auditLabels");
    expect(loadSecuritySettings({ ...valid, modes: { auditLabels: "sandbox" } }).modes.auditLabels).toBe("sandbox");
  });

  it("decision 4: the simulation label profile has the same keys as the security profile and gives the same labels through the one reader", () => {
    const raw = rawSimulationSettings();
    const securityProfile = JSON.parse(readFileSync("infra/profiles/proposed/security-settings.simulation.json", "utf8")) as Record<string, unknown>;
    const labelProfile = JSON.parse(readFileSync("infra/profiles/proposed/label-settings.simulation.json", "utf8")) as Record<string, unknown>;

    for (const key of ["sensitivityLabels", "retentionLabels", "monthlyLabelCallCap"]) {
      expect(Object.keys(labelProfile), key).toContain(key);
      expect(securityProfile[key], key).toEqual(labelProfile[key]);
    }
    expect(loadSecuritySettings(securityProfile).sensitivityLabels).toEqual(loadSecuritySettings(raw).sensitivityLabels);
  });

  it("FR-024: a setting that is not a JSON object is refused", () => {
    expect(fieldRefused(null)).toBe("settings");
    expect(fieldRefused("text")).toBe("settings");
  });
});
