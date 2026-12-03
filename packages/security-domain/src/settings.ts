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

/** One sensitivity label a person copied from Purview into the settings (FR-018). */
export interface SensitivityLabelSetting {
  id: string;
  name: string;
  level: SettingsSensitivityLevel;
}

/** One retention label the hub may apply. A label that declares a record is never listed (decision 5). */
export interface RetentionLabelSetting {
  id: string;
  displayName: string;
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
  /** The one list of sensitivity labels, exactly one for each level. Everything about labels is read from here. */
  sensitivityLabels: readonly SensitivityLabelSetting[];
  /** Worked out from `sensitivityLabels`, never read from the file, so the two cannot disagree (decision 4). */
  sensitivityLabelMapping: { general: string; sensitive: string; restricted: string };
  retentionLabels: readonly RetentionLabelSetting[];
  /** Calls to the metered assign operation allowed in one calendar month (OD-3 decision 4). */
  monthlyLabelCallCap: number;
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
/** PROPOSAL: a placeholder until the cost owner names a figure. At USD 0.00185 a call this is under two dollars a month. */
export const DEFAULT_MONTHLY_LABEL_CALL_CAP = 1000;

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

function readSensitivityLabels(value: unknown): SensitivityLabelSetting[] {
  if (!Array.isArray(value)) throw new SecuritySettingsError("sensitivityLabels", "must be a list with one label for each level");
  const labels: SensitivityLabelSetting[] = [];
  value.forEach((entry, index) => {
    const field = `sensitivityLabels[${index}]`;
    if (!isObject(entry)) throw new SecuritySettingsError(field, "must be an object");
    if (!(SENSITIVITY_LEVELS as readonly unknown[]).includes(entry.level)) {
      throw new SecuritySettingsError(`${field}.level`, "must be general, sensitive or restricted");
    }
    const label: SensitivityLabelSetting = {
      id: nonEmptyString(entry.id, `${field}.id`),
      name: nonEmptyString(entry.name, `${field}.name`),
      level: entry.level as SettingsSensitivityLevel,
    };
    if (labels.some((earlier) => earlier.id === label.id)) throw new SecuritySettingsError(`${field}.id`, "is used by another label");
    labels.push(label);
  });
  // One to one: every level has exactly one label (FR-018).
  const everyLevelOnce = SENSITIVITY_LEVELS.every((level) => labels.filter((label) => label.level === level).length === 1);
  if (labels.length !== SENSITIVITY_LEVELS.length || !everyLevelOnce) {
    throw new SecuritySettingsError("sensitivityLabels", "must name exactly one label for each of general, sensitive and restricted");
  }
  return labels;
}

/** The label id of each level, taken from the list. `readSensitivityLabels` has already checked there is one of each. */
function mappingFromLabels(labels: readonly SensitivityLabelSetting[]): SecuritySettings["sensitivityLabelMapping"] {
  const idOf = (level: SettingsSensitivityLevel): string => (labels.find((label) => label.level === level) as SensitivityLabelSetting).id;
  return { general: idOf("general"), sensitive: idOf("sensitive"), restricted: idOf("restricted") };
}

function readRetentionLabels(value: unknown): RetentionLabelSetting[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new SecuritySettingsError("retentionLabels", "must be a list");
  return value.map((entry, index) => {
    const field = `retentionLabels[${index}]`;
    if (!isObject(entry)) throw new SecuritySettingsError(field, "must be an object");
    // The hub never applies a label that declares a record (decision 5), so such a label cannot be on its list.
    if (entry.declaresRecord === true) {
      throw new SecuritySettingsError(`${field}.declaresRecord`, "is a label that declares a record, which the hub never applies");
    }
    return { id: nonEmptyString(entry.id, `${field}.id`), displayName: nonEmptyString(entry.displayName, `${field}.displayName`) };
  });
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
  // The mapping is worked out from the list. A file that also writes one would hold the labels twice (decision 4).
  if (raw.sensitivityLabelMapping !== undefined) {
    throw new SecuritySettingsError("sensitivityLabelMapping", "is not a setting: it is worked out from sensitivityLabels");
  }
  const sensitivityLabels = readSensitivityLabels(raw.sensitivityLabels);

  return {
    maxElevationMinutes: raw.maxElevationMinutes === undefined ? undefined : positiveWholeNumber(raw.maxElevationMinutes, "maxElevationMinutes"),
    supportRoles: readSupportRoles(raw.supportRoles),
    approverGroupId: raw.approverGroupId === undefined ? undefined : nonEmptyString(raw.approverGroupId, "approverGroupId"),
    supportGroupId: raw.supportGroupId === undefined ? undefined : nonEmptyString(raw.supportGroupId, "supportGroupId"),
    elevationRetentionYears: optionalNumber(raw, "elevationRetentionYears", DEFAULT_RETENTION_YEARS),
    exportAlertThresholdRows: optionalNumber(raw, "exportAlertThresholdRows", DEFAULT_EXPORT_THRESHOLD_ROWS),
    sensitivityLabels,
    sensitivityLabelMapping: mappingFromLabels(sensitivityLabels),
    retentionLabels: readRetentionLabels(raw.retentionLabels),
    monthlyLabelCallCap: optionalNumber(raw, "monthlyLabelCallCap", DEFAULT_MONTHLY_LABEL_CALL_CAP),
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
