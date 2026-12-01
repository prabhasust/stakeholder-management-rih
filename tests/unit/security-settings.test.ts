// Security settings for FR-002, FR-003, FR-004, FR-008, FR-013, FR-018, FR-024, NFR-DAT-01, NFR-SEC-D05 (TS-SET-01).
// FR-002 fail-closed (P-13): a missing limit or list loads, and the elevation rules then accept nothing.
import { describe, expect, it } from "vitest";
import { loadSecuritySettings, SecuritySettingsError } from "../../packages/security-domain/src/settings";

const valid = {
  maxElevationMinutes: 240,
  supportRoles: [{ roleId: "placeholder-support-role-a" }, { roleId: "placeholder-support-role-b" }],
  approverGroupId: "placeholder-elevation-approvers",
  supportGroupId: "placeholder-ust-support",
  sensitivityLabelMapping: { general: "label-general", sensitive: "label-sensitive", restricted: "label-restricted" },
  retentionLabels: ["retention-placeholder-a", "retention-placeholder-b"],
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

  it("FR-018: the three sensitivity-label identifiers are a setting, one per level", () => {
    expect(loadSecuritySettings(valid).sensitivityLabelMapping).toEqual(valid.sensitivityLabelMapping);
    expect(fieldRefused({ ...valid, sensitivityLabelMapping: { general: "a", sensitive: "b" } })).toBe("sensitivityLabelMapping.restricted");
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

  it("FR-024: a setting that is not a JSON object is refused", () => {
    expect(fieldRefused(null)).toBe("settings");
    expect(fieldRefused("text")).toBe("settings");
  });
});
