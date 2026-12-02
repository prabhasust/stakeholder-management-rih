// Security settings for F-008 (research R-15): load and check them once, at start.
// This module imports nothing outward (ADR-005), so it keeps its own list of connector modes.

export type SecurityConnectorMode = "simulated" | "sandbox";

export type SettingsSensitivityLevel = "general" | "sensitive" | "restricted";
const SENSITIVITY_LEVELS: readonly SettingsSensitivityLevel[] = ["general", "sensitive", "restricted"];

export interface SupportRole {
  roleId: string;
  /** The ring-fence scopes an approved elevation of this role opens (FR-002). Empty opens none. */
  scopes: readonly string[];
  /** The sensitivity levels an approved elevation of this role opens (FR-002). Empty opens none. */
  levels: readonly SettingsSensitivityLevel[];
}

export interface SecuritySettings {
  /** Absent means no elevation request is accepted (FR-004, P-13). */
  maxElevationMinutes: number | undefined;
  /** Empty means no elevation request is accepted (FR-002, P-13). */
  supportRoles: readonly SupportRole[];
  /** Absent means no approval gives access (FR-003). */
  approverGroupId: string | undefined;
  supportGroupId: string | undefined;
  elevationRetentionYears: number;
  exportAlertThresholdRows: number;
  sensitivityLabelMapping: { general: string; sensitive: string; restricted: string };
  retentionLabels: readonly string[];
  reconcileIntervalSeconds: number;
  securityMonitorAddress: string;
  privilegedAccessAddress: string;
  auditLabelsAddress: string;
  modes: { auditLabels: SecurityConnectorMode; securityMonitoring: SecurityConnectorMode; privilegedAccess: SecurityConnectorMode };
}

/** Names the setting that is wrong, so the person fixing the file knows where to look. */
export class SecuritySettingsError extends Error {
  public constructor(public readonly field: string, reason: string) {
    super(`Security settings: ${field} ${reason}`);
    this.name = "SecuritySettingsError";
  }
}

const DEFAULT_RETENTION_YEARS = 7; // D-Q10
export const DEFAULT_EXPORT_THRESHOLD_ROWS = 500; // NFR-SEC-D05
const DEFAULT_RECONCILE_SECONDS = 30; // R-15

type Raw = Record<string, unknown>;

function isObject(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new SecuritySettingsError(field, "must be a non-empty text");
  return value;
}

function positiveWholeNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new SecuritySettingsError(field, "must be a positive whole number");
  }
  return value;
}

function address(value: unknown, field: string): string {
  const text = nonEmptyString(value, field);
  try {
    new URL(text);
  } catch {
    throw new SecuritySettingsError(field, "must be an address");
  }
  return text;
}

function optionalNumber(raw: Raw, field: string, fallback: number): number {
  return raw[field] === undefined ? fallback : positiveWholeNumber(raw[field], field);
}

function readSupportRoles(value: unknown): SupportRole[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new SecuritySettingsError("supportRoles", "must be a list");
  return value.map((entry, index) => {
    const roleId = isObject(entry) ? entry.roleId : undefined;
    const field = `supportRoles[${index}]`;
    return {
      roleId: nonEmptyString(roleId, `${field}.roleId`),
      scopes: readTextList(isObject(entry) ? entry.scopes : undefined, `${field}.scopes`),
      levels: readLevels(isObject(entry) ? entry.levels : undefined, `${field}.levels`),
    };
  });
}

/** An absent list is an empty one: a role that names no scope opens none. */
function readTextList(value: unknown, field: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new SecuritySettingsError(field, "must be a list");
  return value.map((entry, index) => nonEmptyString(entry, `${field}[${index}]`));
}

function readLevels(value: unknown, field: string): SettingsSensitivityLevel[] {
  return readTextList(value, field).map((level, index) => {
    if (!(SENSITIVITY_LEVELS as readonly string[]).includes(level)) {
      throw new SecuritySettingsError(`${field}[${index}]`, "must be general, sensitive or restricted");
    }
    return level as SettingsSensitivityLevel;
  });
}

function readLabelMapping(value: unknown): SecuritySettings["sensitivityLabelMapping"] {
  if (!isObject(value)) throw new SecuritySettingsError("sensitivityLabelMapping", "must name a label for each sensitivity level");
  return {
    general: nonEmptyString(value.general, "sensitivityLabelMapping.general"),
    sensitive: nonEmptyString(value.sensitive, "sensitivityLabelMapping.sensitive"),
    restricted: nonEmptyString(value.restricted, "sensitivityLabelMapping.restricted"),
  };
}

function readMode(modes: Raw, key: keyof SecuritySettings["modes"]): SecurityConnectorMode {
  const value = modes[key];
  if (value === undefined) return "simulated";
  if (value === "simulated" || value === "sandbox") return value;
  throw new SecuritySettingsError(`modes.${key}`, "must be simulated or sandbox; live is not allowed here");
}

/** Checks the settings read from the settings file. A bad value stops start; a missing limit or list fails closed. */
export function loadSecuritySettings(raw: unknown): SecuritySettings {
  if (!isObject(raw)) throw new SecuritySettingsError("settings", "must be a JSON object");
  const modes = raw.modes === undefined ? {} : raw.modes;
  if (!isObject(modes)) throw new SecuritySettingsError("modes", "must be an object");

  return {
    maxElevationMinutes: raw.maxElevationMinutes === undefined ? undefined : positiveWholeNumber(raw.maxElevationMinutes, "maxElevationMinutes"),
    supportRoles: readSupportRoles(raw.supportRoles),
    approverGroupId: raw.approverGroupId === undefined ? undefined : nonEmptyString(raw.approverGroupId, "approverGroupId"),
    supportGroupId: raw.supportGroupId === undefined ? undefined : nonEmptyString(raw.supportGroupId, "supportGroupId"),
    elevationRetentionYears: optionalNumber(raw, "elevationRetentionYears", DEFAULT_RETENTION_YEARS),
    exportAlertThresholdRows: optionalNumber(raw, "exportAlertThresholdRows", DEFAULT_EXPORT_THRESHOLD_ROWS),
    sensitivityLabelMapping: readLabelMapping(raw.sensitivityLabelMapping),
    retentionLabels: Array.isArray(raw.retentionLabels)
      ? raw.retentionLabels.map((label, index) => nonEmptyString(label, `retentionLabels[${index}]`))
      : [],
    reconcileIntervalSeconds: optionalNumber(raw, "reconcileIntervalSeconds", DEFAULT_RECONCILE_SECONDS),
    securityMonitorAddress: address(raw.securityMonitorAddress, "securityMonitorAddress"),
    privilegedAccessAddress: address(raw.privilegedAccessAddress, "privilegedAccessAddress"),
    auditLabelsAddress: address(raw.auditLabelsAddress, "auditLabelsAddress"),
    modes: {
      auditLabels: readMode(modes, "auditLabels"),
      securityMonitoring: readMode(modes, "securityMonitoring"),
      privilegedAccess: readMode(modes, "privilegedAccess"),
    },
  };
}
